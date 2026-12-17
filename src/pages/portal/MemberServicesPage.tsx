import React, { useState, useEffect } from 'react';
import {
  Wrench,
  UserCheck,
  HeartPulse,
  AlertTriangle,
  HelpCircle,
  QrCode,
  Sparkles,
  ChevronRight,
  Calendar,
  Clock,
  Target,
  Activity,
  Dumbbell,
  Ruler,
  Scale,
  ShieldAlert,
  AlertCircle,
  Save,
  Eye,
  CheckCircle2,
  X,
  FileCheck,
  ClipboardList,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import type { User } from '../../types/auth';
import type { ServiceRequest, IssueTicket, CoachOption, ClientAssessmentSummary } from '../../types/portal';
import { portalDataService } from '../../services/portalDataService';

interface MemberServicesPageProps {
  currentUser: User;
}

type ServiceMode = 'coach' | 'checkup' | 'issue' | 'support';

export const MemberServicesPage: React.FC<MemberServicesPageProps> = ({ currentUser }) => {
  const draftStorageKey = `fitclub_assessment_draft_${currentUser.id}`;
  const [selectedService, setSelectedService] = useState<ServiceMode>('coach');

  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [tickets, setTickets] = useState<IssueTicket[]>([]);
  const [coaches, setCoaches] = useState<CoachOption[]>(() => portalDataService.getCoaches());
  const [assessments, setAssessments] = useState<ClientAssessmentSummary[]>(() => portalDataService.getClientAssessments());
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form State: Change Coach (stores canonical trainer ID)
  const [targetCoachId, setTargetCoachId] = useState<string>(() => {
    const list = portalDataService.getCoaches();
    const alternate = list.find((c) => c.id !== currentUser.assignedTrainerId);
    return alternate?.id || list[0]?.id || 'tr-ryan';
  });
  const [coachChangeReason, setCoachChangeReason] = useState('');
  const [isSubmittingCoach, setIsSubmittingCoach] = useState(false);
  const [coachSuccessMsg, setCoachSuccessMsg] = useState<string | null>(null);
  const [isSubmittingCheckup, setIsSubmittingCheckup] = useState(false);
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);
  const [isSubmittingSupport, setIsSubmittingSupport] = useState(false);

  // =========================================================================
  // Comprehensive Health & Movement Assessment Form State
  // =========================================================================
  // 1. Assessment Details
  const [assessmentType, setAssessmentType] = useState('Full Biomechanical Assessment');
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [preferredTimeSlot, setPreferredTimeSlot] = useState('Morning (07:00 AM - 09:00 AM)');

  // 2. Fitness Profile
  const [fitnessGoal, setFitnessGoal] = useState('Strength');
  const [activityLevel, setActivityLevel] = useState('Intermediate');
  const [workoutExperience, setWorkoutExperience] = useState('Consistent training for 6 months – 2 years');
  const [workoutFrequency, setWorkoutFrequency] = useState('3 – 4 sessions per week');
  const [heightValue, setHeightValue] = useState('178');
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft/in'>('cm');
  const [weightValue, setWeightValue] = useState('165');
  const [weightUnit, setWeightUnit] = useState<'lbs' | 'kg'>('lbs');

  // 3. Health & Safety Information (with conditional fields)
  const [hasInjuries, setHasInjuries] = useState(false);
  const [injuryBodyArea, setInjuryBodyArea] = useState('Lower Back / Lumbar');
  const [injuryDetails, setInjuryDetails] = useState('');

  const [experiencesPain, setExperiencesPain] = useState(false);
  const [painDetails, setPainDetails] = useState('');

  const [hasMedicalCondition, setHasMedicalCondition] = useState(false);
  const [medicalConditionDetails, setMedicalConditionDetails] = useState('');

  const [hasMedicalModificationAdvice, setHasMedicalModificationAdvice] = useState(false);
  const [medicalModificationDetails, setMedicalModificationDetails] = useState('');

  const [additionalNotes, setAdditionalNotes] = useState('');

  // 4. Consent & Modals
  const [checkupConsent, setCheckupConsent] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [hasLoadedDraft, setHasLoadedDraft] = useState(false);

  // Form State: Report Issue
  const [issueCategory, setIssueCategory] = useState<IssueTicket['category']>('Broken Equipment');
  const [issueLocation, setIssueLocation] = useState('Bench Press Bay 03');
  const [issueQr, setIssueQr] = useState('');
  const [issuePriority, setIssuePriority] = useState<IssueTicket['priority']>('Medium');
  const [issueDesc, setIssueDesc] = useState('');

  // Form State: Member Support
  const [supportCategory, setSupportCategory] = useState('Membership Billing & Invoices');
  const [supportMsg, setSupportMsg] = useState('');

  const refreshData = () => {
    setRequests(portalDataService.getServiceRequests());
    setTickets(portalDataService.getIssueTickets());
    const coachList = portalDataService.getCoaches();
    setCoaches(coachList);
    setAssessments(portalDataService.getClientAssessments());
    if (coachList.length > 0 && !coachList.some((c) => c.id === targetCoachId)) {
      const alt = coachList.find((c) => c.id !== currentUser.assignedTrainerId) || coachList[0];
      setTargetCoachId(alt.id);
    }
  };

  useEffect(() => {
    refreshData();
    const unsub = portalDataService.subscribe(() => {
      refreshData();
    });
    // Check if draft exists for this user
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.assessmentType) setAssessmentType(d.assessmentType);
        if (d.preferredDate) setPreferredDate(d.preferredDate);
        if (d.preferredTimeSlot) setPreferredTimeSlot(d.preferredTimeSlot);
        if (d.fitnessGoal) setFitnessGoal(d.fitnessGoal);
        if (d.activityLevel) setActivityLevel(d.activityLevel);
        if (d.workoutExperience) setWorkoutExperience(d.workoutExperience);
        if (d.workoutFrequency) setWorkoutFrequency(d.workoutFrequency);
        if (d.heightValue) setHeightValue(d.heightValue);
        if (d.heightUnit) setHeightUnit(d.heightUnit);
        if (d.weightValue) setWeightValue(d.weightValue);
        if (d.weightUnit) setWeightUnit(d.weightUnit);
        if (typeof d.hasInjuries === 'boolean') setHasInjuries(d.hasInjuries);
        if (d.injuryBodyArea) setInjuryBodyArea(d.injuryBodyArea);
        if (d.injuryDetails) setInjuryDetails(d.injuryDetails);
        if (typeof d.experiencesPain === 'boolean') setExperiencesPain(d.experiencesPain);
        if (d.painDetails) setPainDetails(d.painDetails);
        if (typeof d.hasMedicalCondition === 'boolean') setHasMedicalCondition(d.hasMedicalCondition);
        if (d.medicalConditionDetails) setMedicalConditionDetails(d.medicalConditionDetails);
        if (typeof d.hasMedicalModificationAdvice === 'boolean') setHasMedicalModificationAdvice(d.hasMedicalModificationAdvice);
        if (d.medicalModificationDetails) setMedicalModificationDetails(d.medicalModificationDetails);
        if (d.additionalNotes) setAdditionalNotes(d.additionalNotes);
        setHasLoadedDraft(true);
      }
    } catch {
      // Ignore parse failure
    }
    return () => unsub();
  }, [currentUser.id]);

  // Handle Save Draft
  const handleSaveDraft = () => {
    const draft = {
      assessmentType,
      preferredDate,
      preferredTimeSlot,
      fitnessGoal,
      activityLevel,
      workoutExperience,
      workoutFrequency,
      heightValue,
      heightUnit,
      weightValue,
      weightUnit,
      hasInjuries,
      injuryBodyArea,
      injuryDetails,
      experiencesPain,
      painDetails,
      hasMedicalCondition,
      medicalConditionDetails,
      hasMedicalModificationAdvice,
      medicalModificationDetails,
      additionalNotes,
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    localStorage.setItem(draftStorageKey, JSON.stringify(draft));
    setFeedback(`Assessment draft saved successfully at ${draft.savedAt}.`);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleClearDraft = () => {
    localStorage.removeItem(draftStorageKey);
    setHasLoadedDraft(false);
    setFeedback('Draft cleared. Form restored to standard defaults.');
    setTimeout(() => setFeedback(null), 3000);
  };

  // Validate form fields
  const validateForm = (): boolean => {
    const errors: string[] = [];
    if (!preferredDate) errors.push('Preferred assessment date is required.');
    if (!heightValue.trim()) errors.push('Height value is required.');
    if (!weightValue.trim()) errors.push('Weight value is required.');
    if (hasInjuries && !injuryDetails.trim()) errors.push('Please describe your injury or physical limitation.');
    if (experiencesPain && !painDetails.trim()) errors.push('Please describe when and where pain or discomfort occurs.');
    if (hasMedicalCondition && !medicalConditionDetails.trim()) errors.push('Please specify the medical condition or restriction.');
    if (hasMedicalModificationAdvice && !medicalModificationDetails.trim()) errors.push('Please specify the medical advice or modification given by your doctor.');
    if (!checkupConsent) errors.push('Consent to share information with coaching staff is required before submission.');

    setValidationErrors(errors);
    return errors.length === 0;
  };

  // Handle Health Checkup submission
  const handleSubmitCheckup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateForm() || isSubmittingCheckup) return;
    setIsSubmittingCheckup(true);

    const injurySummary = hasInjuries
      ? `Yes (${injuryBodyArea}: ${injuryDetails})`
      : experiencesPain
      ? `Pain reported (${painDetails})`
      : 'None reported';

    const details: Record<string, string> = {
      'Client ID': currentUser.id,
      'Client Name': currentUser.name,
      'Member Number': currentUser.memberNumber,
      'Assessment Type': assessmentType,
      'Preferred Date': preferredDate,
      'Scheduled Date': preferredDate,
      'Preferred Time Slot': preferredTimeSlot,
      'Time Window': preferredTimeSlot,
      'Fitness Goal': fitnessGoal,
      'Primary Fitness Goal': fitnessGoal,
      'Activity Level': activityLevel,
      'Workout Experience': workoutExperience,
      'Weekly Frequency': workoutFrequency,
      Height: `${heightValue} ${heightUnit}`,
      Weight: `${weightValue} ${weightUnit}`,
      'Injury / Pain Status': injurySummary,
      'Injuries / Limitations': hasInjuries ? `Yes (${injuryBodyArea}: ${injuryDetails})` : 'No reported injuries',
      'Pain During Activity': experiencesPain ? `Yes (${painDetails})` : 'None reported',
      'Medical Conditions': hasMedicalCondition ? `Yes (${medicalConditionDetails})` : 'None reported',
      'Physician Advice / Modification': hasMedicalModificationAdvice ? `Yes (${medicalModificationDetails})` : 'None reported',
      'Additional Notes': additionalNotes || 'None provided',
    };

    try {
      const created = await portalDataService.submitServiceRequestAsync(
        'Health Checkup',
        `${assessmentType} — ${preferredDate} (${preferredTimeSlot.split(' ')[0]})`,
        details
      );

      localStorage.removeItem(draftStorageKey);
      setHasLoadedDraft(false);
      refreshData();
      setIsReviewModalOpen(false);
      toast.success(`Assessment request #${created.id} sent to your coach!`);
      setFeedback(`Assessment intake booked (#${created.id})! Your request for "${assessmentType}" on ${preferredDate} has been sent to ${currentUser.assignedTrainerName || 'your coach'}.`);
      setTimeout(() => setFeedback(null), 5000);

      setTimeout(() => {
        const el = document.getElementById('my-requests-tracker');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 200);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit assessment intake.');
    } finally {
      setIsSubmittingCheckup(false);
    }
  };

  // Handle Change Coach submission
  const handleSubmitCoachChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingCoach) return;
    const chosen = coaches.find((c) => c.id === targetCoachId) || coaches[0];
    if (!chosen) {
      toast.error('Please select a preferred coach.');
      return;
    }
    setIsSubmittingCoach(true);
    setCoachSuccessMsg(null);
    try {
      const created = await portalDataService.submitServiceRequestAsync(
        'Change Coach',
        `Request Reassignment to ${chosen.name}`,
        {
          memberName: currentUser.name,
          memberNumber: currentUser.memberNumber,
          currentCoach: currentUser.assignedTrainerName || 'Coach Marcus Vance',
          requestedCoachId: chosen.id,
          requestedCoach: chosen.name,
          requestedCoachSpecialization: chosen.specialization,
          reason: coachChangeReason.trim() || 'Schedule compatibility',
        }
      );
      refreshData();
      setCoachChangeReason('');
      const msg = `Request #${created.id} submitted to assign ${chosen.name}. Track its status below under Submitted Concierge Requests.`;
      setCoachSuccessMsg(msg);
      toast.success(`Coach reassignment request (#${created.id}) submitted!`);
      setFeedback('Coach reassignment request submitted for Gym Owner review.');
      setTimeout(() => setFeedback(null), 5000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit coach change request.');
    } finally {
      setIsSubmittingCoach(false);
    }
  };

  // Handle Issue Report submission
  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingIssue) return;
    if (!issueDesc.trim()) {
      setFeedback('Please describe the issue observed.');
      return;
    }
    setIsSubmittingIssue(true);
    try {
      const created = await portalDataService.submitIssueTicketAsync({
        category: issueCategory,
        equipmentOrLocation: issueLocation,
        qrCode: issueQr || undefined,
        priority: issuePriority,
        description: issueDesc,
      });
      refreshData();
      setIssueDesc('');
      toast.success(`Maintenance ticket #${created.id} submitted!`);
      setFeedback(`Maintenance ticket #${created.id} generated. Facility operations notified.`);
      setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit maintenance ticket.');
    } finally {
      setIsSubmittingIssue(false);
    }
  };

  // Handle Support submission
  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingSupport) return;
    if (!supportMsg.trim()) {
      setFeedback('Please enter your support enquiry message.');
      return;
    }
    setIsSubmittingSupport(true);
    try {
      const created = await portalDataService.submitServiceRequestAsync('Member Support', supportCategory, {
        memberName: currentUser.name,
        memberNumber: currentUser.memberNumber,
        enquiryCategory: supportCategory,
        message: supportMsg,
      });
      refreshData();
      setSupportMsg('');
      toast.success(`Support enquiry #${created.id} submitted!`);
      setFeedback(`Enquiry #${created.id} sent to the FitClub Member Relations team.`);
      setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit support enquiry.');
    } finally {
      setIsSubmittingSupport(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="pb-2 border-b border-white/5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f97316] mb-1.5">
          <Wrench className="w-3.5 h-3.5" />
          <span>Auxiliary Member Desk</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white leading-tight">
          Member Services
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Direct concierge requests: coach reassignments, biomechanical checkups, and equipment maintenance reporting.
        </p>
      </div>

      {/* Global Feedback Banner */}
      {feedback && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 rounded-2xl bg-zinc-900 border border-[#f97316]/40 text-[#f97316] text-xs font-bold flex items-center gap-2.5 shadow-lg"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </motion.div>
      )}

      {/* =========================================================================
          FOUR SERVICE TILES GRID (Unchanged layout per brief)
         ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { id: 'coach' as const, title: 'Change Coach', icon: UserCheck, desc: 'Request alternate specialist trainer.' },
          { id: 'checkup' as const, title: 'Health & Movement', icon: HeartPulse, desc: 'Schedule physical movement screen.' },
          { id: 'issue' as const, title: 'Report Facility Issue', icon: AlertTriangle, desc: 'Log equipment repair via QR code.' },
          { id: 'support' as const, title: 'Member Support', icon: HelpCircle, desc: 'Direct message to front desk.' },
        ].map((item) => {
          const Icon = item.icon;
          const isSelected = selectedService === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSelectedService(item.id)}
              className={`p-5 rounded-3xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#181824] border-[#f97316] shadow-xl shadow-[#f97316]/15'
                  : 'bg-[#121217] border-white/10 hover:border-white/20'
              }`}
            >
              <div>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
                  isSelected ? 'bg-[#f97316] text-black' : 'bg-white/5 text-[#f97316]'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-black uppercase text-white mb-1">{item.title}</h3>
                <p className="text-xs text-zinc-400">{item.desc}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-bold">
                <span className={isSelected ? 'text-[#f97316]' : 'text-zinc-500'}>
                  {isSelected ? 'Active Form' : 'Select'}
                </span>
                <ChevronRight className={`w-3.5 h-3.5 ${isSelected ? 'text-[#f97316]' : 'text-zinc-600'}`} />
              </div>
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          ACTIVE WORKFLOW FORM CONTAINER
         ========================================================================= */}
      <div className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl">
        {/* Form 1: Change Coach */}
        {selectedService === 'coach' && (
          <form onSubmit={handleSubmitCoachChange} className="space-y-4 max-w-2xl">
            <div className="mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
                Trainer Adjustment Protocol
              </span>
              <h3 className="text-xl font-black uppercase text-white">Request Coach Reassignment</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Currently assigned to: <strong className="text-white">{currentUser.assignedTrainerName || 'Coach Marcus Vance'}</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Preferred Specialist
              </label>
              <select
                value={targetCoachId}
                onChange={(e) => setTargetCoachId(e.target.value)}
                className="w-full p-3 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
              >
                {coaches.map((coach) => (
                  <option key={coach.id} value={coach.id}>
                    {coach.name} ({coach.specialization}) — {coach.branchName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Reason for Reassignment (Optional)
              </label>
              <textarea
                rows={3}
                value={coachChangeReason}
                onChange={(e) => setCoachChangeReason(e.target.value)}
                placeholder="e.g. Seeking greater focus on Olympic jerk mechanics or morning schedule availability."
                className="w-full p-3 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
              />
            </div>

            {coachSuccessMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{coachSuccessMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmittingCoach}
              className="py-3 px-6 rounded-xl bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-50 text-black font-black text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-lg shadow-[#f97316]/25"
            >
              {isSubmittingCoach ? 'Submitting Request...' : 'Submit Reassignment Request'}
            </button>
          </form>
        )}

        {/* =========================================================================
            Form 2: PROFESSIONAL HEALTH & MOVEMENT ASSESSMENT INTAKE FORM
           ========================================================================= */}
        {selectedService === 'checkup' && (
          <form onSubmit={handleSubmitCheckup} className="space-y-8 max-w-4xl">
            {/* Form Title & Top Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
                  Physical Readiness &amp; Clinical Biomechanics
                </span>
                <h3 className="text-2xl font-black uppercase text-white tracking-tight">
                  Health &amp; Movement Assessment Intake
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Comprehensive 1-on-1 evaluation with certified FitClub strength &amp; mobility specialists.
                </p>
              </div>

              {hasLoadedDraft && (
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full flex items-center gap-1">
                    <Save className="w-3 h-3" /> Draft Loaded
                  </span>
                  <button
                    type="button"
                    onClick={handleClearDraft}
                    className="text-[10px] text-zinc-500 hover:text-white underline cursor-pointer"
                  >
                    Clear Draft
                  </button>
                </div>
              )}
            </div>

            {/* Validation Errors Box */}
            {validationErrors.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs space-y-1"
              >
                <div className="font-bold flex items-center gap-1.5 text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>Please correct the following fields before submitting:</span>
                </div>
                <ul className="list-disc list-inside space-y-0.5 pl-5 text-zinc-300">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </motion.div>
            )}

            {/* -----------------------------------------------------------------
                SECTION 1: Assessment Details
               ----------------------------------------------------------------- */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-white">
                <div className="w-6 h-6 rounded-lg bg-[#f97316]/15 text-[#f97316] flex items-center justify-center text-xs">
                  1
                </div>
                <ClipboardList className="w-4 h-4 text-[#f97316]" />
                <span>Assessment Details &amp; Scheduling</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Assessment Type */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Assessment Type <span className="text-[#f97316]">*</span>
                  </label>
                  <select
                    value={assessmentType}
                    onChange={(e) => setAssessmentType(e.target.value)}
                    className="w-full p-3 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                  >
                    <option value="General Fitness Assessment">General Fitness Assessment (Baseline Stamina, Core &amp; Posture)</option>
                    <option value="Body Composition Assessment">Body Composition Assessment (DEXA/InBody Bioelectrical Impedance)</option>
                    <option value="Mobility & Flexibility Assessment">Mobility &amp; Flexibility Assessment (Joint ROM &amp; Muscle Length)</option>
                    <option value="Strength & Endurance Assessment">Strength &amp; Endurance Assessment (1RM Baselines &amp; Rep Capacity)</option>
                    <option value="Posture & Movement Assessment">Posture &amp; Movement Assessment (Spinal Alignment &amp; Dynamic Gait)</option>
                    <option value="Full Biomechanical Assessment">Full Biomechanical Assessment (Comprehensive 3D Movement Screen)</option>
                  </select>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Conducted in the private biometric consultation suite by a licensed S&amp;C coach.
                  </p>
                </div>

                {/* Preferred Date */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Preferred Assessment Date <span className="text-[#f97316]">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                    />
                  </div>
                </div>

                {/* Preferred Time Slot */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Preferred Time Slot <span className="text-[#f97316]">*</span>
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={preferredTimeSlot}
                      onChange={(e) => setPreferredTimeSlot(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                    >
                      <option value="Morning (07:00 AM - 09:00 AM)">Morning (07:00 AM – 09:00 AM)</option>
                      <option value="Mid-Morning (09:30 AM - 11:30 AM)">Mid-Morning (09:30 AM – 11:30 AM)</option>
                      <option value="Afternoon (01:00 PM - 03:00 PM)">Afternoon (01:00 PM – 03:00 PM)</option>
                      <option value="Late Afternoon (03:30 PM - 05:30 PM)">Late Afternoon (03:30 PM – 05:30 PM)</option>
                      <option value="Evening (06:00 PM - 08:00 PM)">Evening (06:00 PM – 08:00 PM)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* -----------------------------------------------------------------
                SECTION 2: Fitness Profile
               ----------------------------------------------------------------- */}
            <div className="space-y-4 pt-4 border-t border-white/5">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-white">
                <div className="w-6 h-6 rounded-lg bg-[#f97316]/15 text-[#f97316] flex items-center justify-center text-xs">
                  2
                </div>
                <Activity className="w-4 h-4 text-[#f97316]" />
                <span>Fitness Profile &amp; Anthropometrics</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Fitness Goal */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Primary Fitness Goal <span className="text-[#f97316]">*</span>
                  </label>
                  <div className="relative">
                    <Target className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={fitnessGoal}
                      onChange={(e) => setFitnessGoal(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                    >
                      <option value="Weight Loss">Weight Loss &amp; Fat Reduction</option>
                      <option value="Muscle Gain">Muscle Gain &amp; Hypertrophy</option>
                      <option value="Strength">Maximal Strength &amp; Power</option>
                      <option value="Endurance">Cardiovascular Endurance &amp; Stamina</option>
                      <option value="General Fitness">General Fitness &amp; Longevity</option>
                    </select>
                  </div>
                </div>

                {/* Current Activity Level */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Current Activity Level <span className="text-[#f97316]">*</span>
                  </label>
                  <div className="relative">
                    <Dumbbell className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={activityLevel}
                      onChange={(e) => setActivityLevel(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                    >
                      <option value="Beginner">Beginner (Sedentary or 0–1 workouts/week)</option>
                      <option value="Intermediate">Intermediate (Consistent 2–3 workouts/week)</option>
                      <option value="Advanced">Advanced (Dedicated 4+ athletic sessions/week)</option>
                    </select>
                  </div>
                </div>

                {/* Workout Experience */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Previous Workout Experience <span className="text-[#f97316]">*</span>
                  </label>
                  <select
                    value={workoutExperience}
                    onChange={(e) => setWorkoutExperience(e.target.value)}
                    className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                  >
                    <option value="Beginner / First time joining a gym (< 6 months)">Beginner / Novice (&lt; 6 months)</option>
                    <option value="Consistent training for 6 months – 2 years">Consistent training for 6 months – 2 years</option>
                    <option value="Experienced lifter (2 – 5 years)">Experienced lifter (2 – 5 years)</option>
                    <option value="Advanced / Competitive athlete (5+ years)">Advanced / Competitive athlete (5+ years)</option>
                  </select>
                </div>

                {/* Current Workout Frequency */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Current Workout Frequency <span className="text-[#f97316]">*</span>
                  </label>
                  <select
                    value={workoutFrequency}
                    onChange={(e) => setWorkoutFrequency(e.target.value)}
                    className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                  >
                    <option value="1 – 2 sessions per week">1 – 2 sessions per week</option>
                    <option value="3 – 4 sessions per week">3 – 4 sessions per week</option>
                    <option value="5 – 6 sessions per week">5 – 6 sessions per week</option>
                    <option value="Daily / High volume">Daily / High volume</option>
                  </select>
                </div>

                {/* Height with unit toggle */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Height <span className="text-[#f97316]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Ruler className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={heightValue}
                        onChange={(e) => setHeightValue(e.target.value)}
                        placeholder={heightUnit === 'cm' ? 'e.g. 178' : 'e.g. 5\'10"'}
                        className="w-full pl-10 pr-3 py-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                      />
                    </div>
                    <div className="flex rounded-xl bg-zinc-950 border border-white/10 p-0.5">
                      {(['cm', 'ft/in'] as const).map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setHeightUnit(unit)}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                            heightUnit === unit
                              ? 'bg-[#f97316] text-black'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Weight with unit toggle */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Weight <span className="text-[#f97316]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Scale className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="number"
                        required
                        value={weightValue}
                        onChange={(e) => setWeightValue(e.target.value)}
                        placeholder={weightUnit === 'lbs' ? 'e.g. 165' : 'e.g. 75'}
                        className="w-full pl-10 pr-3 py-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                      />
                    </div>
                    <div className="flex rounded-xl bg-zinc-950 border border-white/10 p-0.5">
                      {(['lbs', 'kg'] as const).map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setWeightUnit(unit)}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                            weightUnit === unit
                              ? 'bg-[#f97316] text-black'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* -----------------------------------------------------------------
                SECTION 3: Health & Safety Screening (Conditional Fields)
               ----------------------------------------------------------------- */}
            <div className="space-y-4 pt-4 border-t border-white/5">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-white">
                <div className="w-6 h-6 rounded-lg bg-[#f97316]/15 text-[#f97316] flex items-center justify-center text-xs">
                  3
                </div>
                <ShieldAlert className="w-4 h-4 text-[#f97316]" />
                <span>Health &amp; Safety Information (PAR-Q Aligned)</span>
              </div>
              <p className="text-xs text-zinc-400">
                To guarantee safe training adaptations, please answer the questions below. Additional details appear only when relevant.
              </p>

              <div className="space-y-4">
                {/* Question 1: Injuries or physical limitations */}
                <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-zinc-200">
                      Do you currently have any injuries or physical limitations?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setHasInjuries(false)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          !hasInjuries
                            ? 'bg-[#f97316] text-black font-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                        }`}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => setHasInjuries(true)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          hasInjuries
                            ? 'bg-[#f97316] text-black font-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                        }`}
                      >
                        Yes
                      </button>
                    </div>
                  </div>

                  {/* Conditional: Injury Fields */}
                  {hasInjuries && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="pt-3 border-t border-white/10 space-y-3"
                    >
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Primary Affected Body Area <span className="text-[#f97316]">*</span>
                        </label>
                        <select
                          value={injuryBodyArea}
                          onChange={(e) => setInjuryBodyArea(e.target.value)}
                          className="w-full p-2.5 bg-zinc-900 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                        >
                          <option value="Neck / Cervical">Neck / Cervical Spine</option>
                          <option value="Shoulders / Rotator Cuff">Shoulders / Rotator Cuff</option>
                          <option value="Lower Back / Lumbar">Lower Back / Lumbar Spine</option>
                          <option value="Hips / Pelvis">Hips / Pelvis / Groin</option>
                          <option value="Knees / Patellofemoral">Knees / Patellofemoral Joint</option>
                          <option value="Ankles / Feet">Ankles / Achilles / Feet</option>
                          <option value="Wrists / Elbows">Wrists / Forearms / Elbows</option>
                          <option value="Other">Other Joint or Soft Tissue</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Injury Details &amp; Symptom Description <span className="text-[#f97316]">*</span>
                        </label>
                        <textarea
                          rows={2}
                          value={injuryDetails}
                          onChange={(e) => setInjuryDetails(e.target.value)}
                          placeholder="e.g. Mild lumbar disc bulge diagnosed 8 months ago. Squats feel okay up to 185 lbs but stiffness occurs the next day."
                          className="w-full p-2.5 bg-zinc-900 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
                        />
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Question 2: Pain or discomfort during physical activity */}
                <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-zinc-200">
                      Do you experience pain or discomfort during physical activity?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setExperiencesPain(false)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          !experiencesPain
                            ? 'bg-[#f97316] text-black font-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                        }`}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => setExperiencesPain(true)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          experiencesPain
                            ? 'bg-[#f97316] text-black font-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                        }`}
                      >
                        Yes
                      </button>
                    </div>
                  </div>

                  {/* Conditional: Pain Details */}
                  {experiencesPain && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="pt-3 border-t border-white/10"
                    >
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                        Describe when the pain or discomfort occurs <span className="text-[#f97316]">*</span>
                      </label>
                      <input
                        type="text"
                        value={painDetails}
                        onChange={(e) => setPainDetails(e.target.value)}
                        placeholder="e.g. Anterior shoulder pinching when pressing overhead or deep benching."
                        className="w-full p-2.5 bg-zinc-900 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
                      />
                    </motion.div>
                  )}
                </div>

                {/* Question 3: Health condition or exercise restriction */}
                <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-zinc-200">
                      Is there any health condition or exercise restriction that the trainer should know about?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setHasMedicalCondition(false)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          !hasMedicalCondition
                            ? 'bg-[#f97316] text-black font-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                        }`}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => setHasMedicalCondition(true)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          hasMedicalCondition
                            ? 'bg-[#f97316] text-black font-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                        }`}
                      >
                        Yes
                      </button>
                    </div>
                  </div>

                  {/* Conditional: Health Condition Details */}
                  {hasMedicalCondition && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="pt-3 border-t border-white/10"
                    >
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                        Health Condition or Physical Restriction Details <span className="text-[#f97316]">*</span>
                      </label>
                      <input
                        type="text"
                        value={medicalConditionDetails}
                        onChange={(e) => setMedicalConditionDetails(e.target.value)}
                        placeholder="e.g. Mild asthma (exercise-induced), high blood pressure under physician supervision."
                        className="w-full p-2.5 bg-zinc-900 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
                      />
                    </motion.div>
                  )}
                </div>

                {/* Question 4: Healthcare professional advised to avoid/modify */}
                <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-zinc-200">
                      Has a healthcare professional advised you to avoid or modify any physical activities?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setHasMedicalModificationAdvice(false)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          !hasMedicalModificationAdvice
                            ? 'bg-[#f97316] text-black font-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                        }`}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => setHasMedicalModificationAdvice(true)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          hasMedicalModificationAdvice
                            ? 'bg-[#f97316] text-black font-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                        }`}
                      >
                        Yes
                      </button>
                    </div>
                  </div>

                  {/* Conditional: Modification Advice Details */}
                  {hasMedicalModificationAdvice && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="pt-3 border-t border-white/10"
                    >
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                        Doctor / Physical Therapist Recommendations <span className="text-[#f97316]">*</span>
                      </label>
                      <input
                        type="text"
                        value={medicalModificationDetails}
                        onChange={(e) => setMedicalModificationDetails(e.target.value)}
                        placeholder="e.g. Recommended avoiding heavy axial spinal loading until lumbar re-check next month."
                        className="w-full p-2.5 bg-zinc-900 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
                      />
                    </motion.div>
                  )}
                </div>

                {/* Optional Additional Information Field */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Additional Information / Coach Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="Any specific movements you want evaluated, personal milestones, or upcoming events."
                    className="w-full p-3 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
                  />
                </div>
              </div>
            </div>

            {/* -----------------------------------------------------------------
                SECTION 4: Consent & Authorization
               ----------------------------------------------------------------- */}
            <div className="space-y-4 pt-4 border-t border-white/5">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-white">
                <div className="w-6 h-6 rounded-lg bg-[#f97316]/15 text-[#f97316] flex items-center justify-center text-xs">
                  4
                </div>
                <FileCheck className="w-4 h-4 text-[#f97316]" />
                <span>Informed Consent &amp; Privacy Authorization</span>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5 text-xs text-zinc-300 leading-relaxed space-y-2">
                <p>
                  I understand that this assessment evaluates my baseline fitness, joint movement patterns, and physiological readiness to exercise. The information provided will be securely shared only with authorized FitClub certified trainers and coaching staff to ensure personalized programming safety and effectiveness.
                </p>
                <p className="text-zinc-500 text-[11px]">
                  FitClub strictly adheres to data privacy standards and will never disclose or monetize member assessment records with unauthorized third parties.
                </p>
              </div>

              <div>
                <label className="flex items-start gap-3 cursor-pointer text-xs text-zinc-300 select-none">
                  <input
                    type="checkbox"
                    checked={checkupConsent}
                    onChange={(e) => setCheckupConsent(e.target.checked)}
                    className="mt-0.5 rounded accent-[#f97316] w-4 h-4"
                  />
                  <span>
                    I confirm the accuracy of the provided information and authorize FitClub coaching personnel to conduct this movement screen. <span className="text-[#f97316]">*</span>
                  </span>
                </label>
              </div>
            </div>

            {/* -----------------------------------------------------------------
                SECTION 5: Action Controls (Save Draft, Review, Submit)
               ----------------------------------------------------------------- */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center gap-3">
              {/* Save as Draft */}
              <button
                type="button"
                onClick={handleSaveDraft}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer border border-white/10 flex items-center justify-center gap-2"
              >
                <Save className="w-3.5 h-3.5 text-zinc-400" />
                <span>Save as Draft</span>
              </button>

              {/* Review Details */}
              <button
                type="button"
                onClick={() => {
                  if (validateForm()) {
                    setIsReviewModalOpen(true);
                  }
                }}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer border border-white/15 flex items-center justify-center gap-2"
              >
                <Eye className="w-3.5 h-3.5 text-[#f97316]" />
                <span>Review Details</span>
              </button>

              {/* Submit Assessment Request */}
              <button
                type="submit"
                className="w-full sm:flex-1 py-3.5 px-6 rounded-xl bg-[#f97316] hover:bg-[#ea580c] active:scale-[0.98] text-black font-black text-xs uppercase tracking-wider transition-all duration-150 cursor-pointer shadow-lg shadow-[#f97316]/25 flex items-center justify-center gap-2 sm:ml-auto"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Submit Assessment Request</span>
              </button>
            </div>
          </form>
        )}

        {/* Form 3: Report Facility Issue (QR Compatible) */}
        {selectedService === 'issue' && (
          <form onSubmit={handleSubmitIssue} className="space-y-4 max-w-2xl">
            <div className="mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
                Equipment Maintenance Dispatch
              </span>
              <h3 className="text-xl font-black uppercase text-white">Report Gym Issue or Fault</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Every station has an equipment QR code. Scan or enter details below for rapid maintenance response.
              </p>
            </div>

            {/* Quick QR Pre-fill Simulator */}
            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-[#f97316]" />
                Simulate Station QR Scan:
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIssueLocation('Olympic Flat Bench Press #04');
                    setIssueQr('QR-BENCH-04');
                    setIssueCategory('Broken Equipment');
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[#f97316] font-mono text-[10px]"
                >
                  Bench 04
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIssueLocation('Sprint Turf Bay East');
                    setIssueQr('QR-TURF-01');
                    setIssueCategory('Cleanliness');
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[#f97316] font-mono text-[10px]"
                >
                  Turf 01
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Issue Category
                </label>
                <select
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value as IssueTicket['category'])}
                  className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                >
                  <option value="Broken Equipment">Broken / Faulty Equipment</option>
                  <option value="Cleanliness">Cleanliness &amp; Sanitization</option>
                  <option value="Damaged Facility">Damaged Flooring / Fixture</option>
                  <option value="Safety Concern">Safety Hazard</option>
                  <option value="Other">Other Facility Enquiry</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Priority
                </label>
                <select
                  value={issuePriority}
                  onChange={(e) => setIssuePriority(e.target.value as IssueTicket['priority'])}
                  className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                >
                  <option value="Low">Low (Cosmetic / Informational)</option>
                  <option value="Medium">Medium (Attention Required)</option>
                  <option value="High">High (Immediate Safety / Out of Service)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Location or Equipment Name
              </label>
              <input
                type="text"
                required
                value={issueLocation}
                onChange={(e) => setIssueLocation(e.target.value)}
                placeholder="e.g. Cable Cross-over station 2 or Olympic Platform 3"
                className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Description of Problem
              </label>
              <textarea
                rows={3}
                required
                value={issueDesc}
                onChange={(e) => setIssueDesc(e.target.value)}
                placeholder="Provide details (e.g. cable pin jamming, bench locking mechanism loose)."
                className="w-full p-3 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
              />
            </div>

            <button
              type="submit"
              className="py-3 px-6 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-lg shadow-[#f97316]/25"
            >
              Submit Ticket to Maintenance
            </button>
          </form>
        )}

        {/* Form 4: Member Support */}
        {selectedService === 'support' && (
          <form onSubmit={handleSubmitSupport} className="space-y-4 max-w-2xl">
            <div className="mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
                Member Concierge
              </span>
              <h3 className="text-xl font-black uppercase text-white">Direct Front Desk Support</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Reach the facility operations team for account enquiries, lost property, or general feedback.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Category
              </label>
              <select
                value={supportCategory}
                onChange={(e) => setSupportCategory(e.target.value)}
                className="w-full p-3 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
              >
                <option value="Membership Billing & Invoices">Membership Billing &amp; Invoices</option>
                <option value="Facility Access & Key Cards">Facility Access &amp; Key Cards</option>
                <option value="Locker Room & Amenities">Locker Room &amp; Amenities</option>
                <option value="General Question">General Question</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Your Message
              </label>
              <textarea
                rows={4}
                required
                value={supportMsg}
                onChange={(e) => setSupportMsg(e.target.value)}
                placeholder="Type your message here..."
                className="w-full p-3 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
              />
            </div>

            <button
              type="submit"
              className="py-3 px-6 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-lg shadow-[#f97316]/25"
            >
              Send Message to Front Desk
            </button>
          </form>
        )}
      </div>

      {/* =========================================================================
          REVIEW ASSESSMENT DETAILS MODAL
         ========================================================================= */}
      <AnimatePresence>
        {isReviewModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/15 max-w-xl w-full relative shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center mb-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-3 py-1 rounded-full inline-block mb-2">
                  Review &amp; Verification
                </span>
                <h3 className="text-2xl font-black uppercase tracking-tight text-white mb-1">
                  Confirm Assessment Details
                </h3>
                <p className="text-xs text-zinc-400">
                  Please verify your submitted health and fitness profile before final booking.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                {/* 1. Schedule */}
                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/5 space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-[#f97316] block">
                    Assessment Appointment
                  </span>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Type:</span>
                    <span>{assessmentType}</span>
                  </div>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Date &amp; Time:</span>
                    <span>{preferredDate} • {preferredTimeSlot}</span>
                  </div>
                </div>

                {/* 2. Fitness Profile */}
                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/5 space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-[#f97316] block">
                    Fitness &amp; Anthropometrics
                  </span>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Primary Goal:</span>
                    <span>{fitnessGoal}</span>
                  </div>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Activity Level:</span>
                    <span>{activityLevel}</span>
                  </div>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Weekly Frequency:</span>
                    <span>{workoutFrequency}</span>
                  </div>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Height &amp; Weight:</span>
                    <span>{heightValue} {heightUnit} • {weightValue} {weightUnit}</span>
                  </div>
                </div>

                {/* 3. Safety Screening */}
                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/5 space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-[#f97316] block">
                    Health &amp; Safety Screening
                  </span>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Injuries / Limitations:</span>
                    <span className={hasInjuries ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                      {hasInjuries ? `Yes (${injuryBodyArea})` : 'None'}
                    </span>
                  </div>
                  {hasInjuries && (
                    <p className="text-[11px] text-zinc-400 bg-zinc-900 p-2 rounded-lg">
                      {injuryDetails}
                    </p>
                  )}
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Exercise Pain / Discomfort:</span>
                    <span className={experiencesPain ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                      {experiencesPain ? `Yes (${painDetails})` : 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Health Conditions:</span>
                    <span className={hasMedicalCondition ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                      {hasMedicalCondition ? `Yes (${medicalConditionDetails})` : 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between text-white font-medium">
                    <span className="text-zinc-400">Physician Modification Advice:</span>
                    <span className={hasMedicalModificationAdvice ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                      {hasMedicalModificationAdvice ? `Yes (${medicalModificationDetails})` : 'None'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-6 border-t border-white/10 mt-6">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Back to Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitCheckup()}
                  className="flex-1 py-3 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-colors shadow-lg shadow-[#f97316]/25 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Confirm &amp; Book</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MY SUBMITTED REQUESTS & ISSUE TICKETS (Transparency Tracking)
         ========================================================================= */}
      <div id="my-requests-tracker" className="grid grid-cols-1 lg:grid-cols-2 gap-6 scroll-mt-24">
        {/* Service Requests */}
        <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-lg font-black uppercase tracking-tight text-white">
              Submitted Concierge Requests
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              {requests.length} Requests
            </span>
          </div>
          <p className="text-xs text-zinc-400 mb-5">
            Track status of coach changes and fitness assessment bookings.
          </p>

          <div className="space-y-3">
            {requests.length === 0 ? (
              <div className="py-6 text-center text-xs text-zinc-500">No active requests on file.</div>
            ) : (
              requests.map((r) => (
                <div key={r.id} className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#f97316]">{r.id}</span>
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      {r.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white">{r.subject}</h4>
                  
                  {/* Detailed structured tags */}
                  {r.details && (
                    <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] text-zinc-400 font-mono">
                      {r.details['Scheduled Date'] && (
                        <span className="bg-white/5 px-2 py-0.5 rounded border border-white/5">
                          Date: {r.details['Scheduled Date']}
                        </span>
                      )}
                      {r.details['Time Window'] && (
                        <span className="bg-white/5 px-2 py-0.5 rounded border border-white/5">
                          {r.details['Time Window'].split(' ')[0]}
                        </span>
                      )}
                      {r.details['Primary Fitness Goal'] && (
                        <span className="bg-[#f97316]/10 text-[#f97316] px-2 py-0.5 rounded border border-[#f97316]/20 font-sans font-bold">
                          Goal: {r.details['Primary Fitness Goal']}
                        </span>
                      )}
                    </div>
                  )}

                  {r.staffNotesVisibleToMember && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-200 leading-relaxed">
                      <span className="font-bold text-emerald-400">Staff Response: </span>
                      {r.staffNotesVisibleToMember}
                    </div>
                  )}

                  <span className="text-[10px] text-zinc-500 block">Submitted on {r.createdAt}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Maintenance Issue Tickets */}
        <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-lg font-black uppercase tracking-tight text-white">
              Equipment &amp; Facility Reports
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              {tickets.length} Reports
            </span>
          </div>
          <p className="text-xs text-zinc-400 mb-5">
            Status of reported issues, faults, and maintenance dispatches.
          </p>

          <div className="space-y-3">
            {tickets.length === 0 ? (
              <div className="py-6 text-center text-xs text-zinc-500">No issue reports logged.</div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold text-zinc-300">{t.id}</span>
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${
                      t.status === 'Resolved'
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                        : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white mb-0.5">{t.equipmentOrLocation}</h4>
                  <p className="text-xs text-zinc-400 mb-1">{t.description}</p>
                  {t.staffNotesVisibleToMember && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-200 leading-relaxed my-2">
                      <span className="font-bold text-emerald-400">Maintenance Update: </span>
                      {t.staffNotesVisibleToMember}
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-mono">
                    <span>Priority: {t.priority}</span>
                    <span>•</span>
                    <span>Logged {t.createdAt}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Member-Visible Assessment Results Synced from Coach */}
      {assessments.length > 0 && (
        <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-lg font-black uppercase tracking-tight text-white">
              Recorded Coach Assessment Summaries
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              {assessments.length} Reports
            </span>
          </div>
          <p className="text-xs text-zinc-400 mb-5">
            Member-visible summaries and biometric benchmarks logged by your assigned coach.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assessments.map((a) => (
              <div key={a.id} className="p-4 rounded-2xl bg-zinc-950/80 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase text-white">{a.type}</span>
                  <span className="text-[10px] font-mono text-[#f97316] bg-[#f97316]/10 px-2 py-0.5 rounded border border-[#f97316]/20">
                    {a.date}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{a.memberVisibleSummary}</p>
                {a.metrics && a.metrics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {a.metrics.slice(0, 4).map((m, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono bg-white/5 border border-white/10 px-2 py-0.5 rounded text-zinc-300"
                      >
                        {m.name}: <strong className="text-white">{m.value}</strong> {m.unit}
                      </span>
                    ))}
                  </div>
                )}
                <div className="text-[10px] text-zinc-500 flex items-center justify-between pt-1 border-t border-white/5">
                  <span>Evaluated by {a.trainerName}</span>
                  {a.nextReviewDate && <span>Next Review: {a.nextReviewDate}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};