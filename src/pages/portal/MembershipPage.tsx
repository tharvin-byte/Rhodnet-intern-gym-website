import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  CheckCircle2,
  PauseCircle,
  XCircle,
  FileText,
  AlertCircle,
  Sparkles,
  ArrowRight,
  X,
  Printer,
  Receipt,
  ShieldCheck,
  Check,
  Calendar,
  DollarSign,
  Layers,
  Lock,
  HeartPulse,
  Dumbbell,
  Shield,
  Award,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { MembershipRecord, PaymentReceipt } from '../../types/portal';
import type { User } from '../../types/auth';
import type { PlanItem } from '../../types';
import { PLANS_DATA, SPECIALIZED_PLANS_DATA } from '../../data/gymData';
import { ComparePlansModal } from '../../components/ComparePlansModal';
import { portalDataService } from '../../services/portalDataService';
import type { PortalTab } from '../../components/portal/PortalShell';

interface MembershipPageProps {
  currentUser: User;
  onNavigateTab: (tab: PortalTab) => void;
}

export type MembershipSubTab = 'my_membership' | 'explore_plans' | 'billing_payments';
export type BillingFrequency = 'monthly' | 'quarterly' | 'yearly';
export type PlanCategoryTab = 'all' | 'membership' | 'specialized';

interface TierPricing {
  rate: string;
  displayAmount: string;
  periodLabel: string;
  billingCycleLabel: string;
  savingsBadge?: string;
  rawPrice: number;
}

const TIER_PRICING_CONFIG: Record<string, Record<BillingFrequency, TierPricing>> = {
  // Standard Membership Tiers
  basic: {
    monthly: {
      rate: '$59 / month',
      displayAmount: '$59',
      periodLabel: 'per month',
      billingCycleLabel: 'Monthly Membership',
      rawPrice: 59,
    },
    quarterly: {
      rate: '$159 / quarter',
      displayAmount: '$53',
      periodLabel: 'per month (billed $159/qtr)',
      billingCycleLabel: 'Quarterly Membership',
      savingsBadge: 'Save 10%',
      rawPrice: 159,
    },
    yearly: {
      rate: '$588 / year',
      displayAmount: '$49',
      periodLabel: 'per month (billed $588/yr)',
      billingCycleLabel: 'Annual Membership (Billed Annually)',
      savingsBadge: 'Save 17%',
      rawPrice: 588,
    },
  },
  premium: {
    monthly: {
      rate: '$109 / month',
      displayAmount: '$109',
      periodLabel: 'per month',
      billingCycleLabel: 'Monthly Membership',
      rawPrice: 109,
    },
    quarterly: {
      rate: '$297 / quarter',
      displayAmount: '$99',
      periodLabel: 'per month (billed $297/qtr)',
      billingCycleLabel: 'Quarterly Membership',
      savingsBadge: 'Save 10%',
      rawPrice: 297,
    },
    yearly: {
      rate: '$1,068 / year',
      displayAmount: '$89',
      periodLabel: 'per month (billed $1,068/yr)',
      billingCycleLabel: 'Annual Membership (Billed Annually)',
      savingsBadge: 'Save 18%',
      rawPrice: 1068,
    },
  },
  elite: {
    monthly: {
      rate: '$189 / month',
      displayAmount: '$189',
      periodLabel: 'per month',
      billingCycleLabel: 'Monthly Membership',
      rawPrice: 189,
    },
    quarterly: {
      rate: '$507 / quarter',
      displayAmount: '$169',
      periodLabel: 'per month (billed $507/qtr)',
      billingCycleLabel: 'Quarterly Membership',
      savingsBadge: 'Save 11%',
      rawPrice: 507,
    },
    yearly: {
      rate: '$1,788 / year',
      displayAmount: '$149',
      periodLabel: 'per month (billed $1,788/yr)',
      billingCycleLabel: 'Annual Membership (Monthly Autopay)',
      savingsBadge: 'Save 21%',
      rawPrice: 1788,
    },
  },

  // Specialized Coaching Programs
  'prenatal-postnatal': {
    monthly: {
      rate: '$139 / month',
      displayAmount: '$139',
      periodLabel: 'per month',
      billingCycleLabel: 'Monthly Coaching Plan',
      rawPrice: 139,
    },
    quarterly: {
      rate: '$375 / quarter',
      displayAmount: '$125',
      periodLabel: 'per month (billed $375/qtr)',
      billingCycleLabel: 'Quarterly Coaching Plan',
      savingsBadge: 'Save 10%',
      rawPrice: 375,
    },
    yearly: {
      rate: '$1,344 / year',
      displayAmount: '$112',
      periodLabel: 'per month (billed $1,344/yr)',
      billingCycleLabel: 'Annual Coaching Plan',
      savingsBadge: 'Save 19%',
      rawPrice: 1344,
    },
  },
  calisthenics: {
    monthly: {
      rate: '$129 / month',
      displayAmount: '$129',
      periodLabel: 'per month',
      billingCycleLabel: 'Monthly Coaching Plan',
      rawPrice: 129,
    },
    quarterly: {
      rate: '$348 / quarter',
      displayAmount: '$116',
      periodLabel: 'per month (billed $348/qtr)',
      billingCycleLabel: 'Quarterly Coaching Plan',
      savingsBadge: 'Save 10%',
      rawPrice: 348,
    },
    yearly: {
      rate: '$1,248 / year',
      displayAmount: '$104',
      periodLabel: 'per month (billed $1,248/yr)',
      billingCycleLabel: 'Annual Coaching Plan',
      savingsBadge: 'Save 19%',
      rawPrice: 1248,
    },
  },
  'active-aging': {
    monthly: {
      rate: '$119 / month',
      displayAmount: '$119',
      periodLabel: 'per month',
      billingCycleLabel: 'Monthly Coaching Plan',
      rawPrice: 119,
    },
    quarterly: {
      rate: '$321 / quarter',
      displayAmount: '$107',
      periodLabel: 'per month (billed $321/qtr)',
      billingCycleLabel: 'Quarterly Coaching Plan',
      savingsBadge: 'Save 10%',
      rawPrice: 321,
    },
    yearly: {
      rate: '$1,140 / year',
      displayAmount: '$95',
      periodLabel: 'per month (billed $1,140/yr)',
      billingCycleLabel: 'Annual Coaching Plan',
      savingsBadge: 'Save 20%',
      rawPrice: 1140,
    },
  },
  'competition-prep': {
    monthly: {
      rate: '$219 / month',
      displayAmount: '$219',
      periodLabel: 'per month',
      billingCycleLabel: 'Monthly Coaching Plan',
      rawPrice: 219,
    },
    quarterly: {
      rate: '$591 / quarter',
      displayAmount: '$197',
      periodLabel: 'per month (billed $591/qtr)',
      billingCycleLabel: 'Quarterly Coaching Plan',
      savingsBadge: 'Save 10%',
      rawPrice: 591,
    },
    yearly: {
      rate: '$2,100 / year',
      displayAmount: '$175',
      periodLabel: 'per month (billed $2,100/yr)',
      billingCycleLabel: 'Annual Coaching Plan',
      savingsBadge: 'Save 20%',
      rawPrice: 2100,
    },
  },
};

const TIER_ORDER: Record<string, number> = {
  basic: 1,
  premium: 2,
  elite: 3,
  'active-aging': 2,
  calisthenics: 2,
  'prenatal-postnatal': 2,
  'competition-prep': 4,
};

const SPECIALTY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'prenatal-postnatal': HeartPulse,
  calisthenics: Dumbbell,
  'active-aging': Shield,
  'competition-prep': Award,
};

export const MembershipPage: React.FC<MembershipPageProps> = ({
  currentUser,
  onNavigateTab,
}) => {
  // Navigation Subdivisions: 1. My Membership | 2. Explore Plans | 3. Billing & Payments
  const [activeSubTab, setActiveSubTab] = useState<MembershipSubTab>('my_membership');

  // Core Data State — initialized synchronously to prevent loading flashes
  const [membership, setMembership] = useState<MembershipRecord | null>(() => portalDataService.getMembership());
  const [payments, setPayments] = useState<PaymentReceipt[]>(() => portalDataService.getPayments());

  // Explore Plans Category State: 'membership' | 'specialized' | 'all'
  const [planCategoryTab, setPlanCategoryTab] = useState<PlanCategoryTab>('membership');
  const [selectedBillingFrequency, setSelectedBillingFrequency] = useState<BillingFrequency>('monthly');
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [planToConfirm, setPlanToConfirm] = useState<PlanItem | null>(null);
  const [hasAuthorizedChange, setHasAuthorizedChange] = useState(false);

  // Modals for My Membership & Billing
  const [isPauseModalOpen, setIsPauseModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceipt | null>(null);

  // Pause Form State
  const [pauseStartDate, setPauseStartDate] = useState('');
  const [pauseResumeDate, setPauseResumeDate] = useState('');
  const [pauseReason, setPauseReason] = useState('');

  // Status feedback
  const [feedback, setFeedback] = useState<string | null>(null);

  const refreshData = () => {
    setMembership(portalDataService.getMembership());
    setPayments(portalDataService.getPayments());
  };

  useEffect(() => {
    refreshData();
    const unsub = portalDataService.subscribe(refreshData);
    return () => unsub();
  }, []);

  const handlePauseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pauseStartDate || !pauseResumeDate) {
      setFeedback('Please specify both the pause start date and expected resume date.');
      return;
    }

    try {
      portalDataService.requestMembershipPause({
        startDate: pauseStartDate,
        resumeDate: pauseResumeDate,
        reason: pauseReason || 'Travel / Medical Pause',
      });
      refreshData();
      setIsPauseModalOpen(false);
      setFeedback('Pause request registered. Your membership will temporarily pause on the requested date.');
      setTimeout(() => setFeedback(null), 4500);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFeedback(err.message);
      }
    }
  };

  const handleCancelSubmit = () => {
    try {
      portalDataService.requestMembershipCancellation();
      refreshData();
      setIsCancelModalOpen(false);
      setFeedback('Cancellation request submitted according to the 30-day notice policy.');
      setTimeout(() => setFeedback(null), 4500);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFeedback(err.message);
      }
    }
  };

  // Plan Selection from Explore Plans or Compare Modal
  const initiatePlanChange = (plan: PlanItem) => {
    setPlanToConfirm(plan);
    setHasAuthorizedChange(false);
  };

  const handleConfirmPlanChange = () => {
    if (!planToConfirm || !membership) return;

    const tierKey = planToConfirm.id.toLowerCase();
    const pricing = TIER_PRICING_CONFIG[tierKey]?.[selectedBillingFrequency] || {
      rate: '$109 / month',
      billingCycleLabel: 'Monthly Membership',
    };

    const isSpecialized = planToConfirm.category === 'specialized';
    const newTier = isSpecialized
      ? 'Specialized'
      : ((planToConfirm.id.charAt(0).toUpperCase() + planToConfirm.id.slice(1)) as
          | 'Basic'
          | 'Premium'
          | 'Elite');

    portalDataService.updateMembershipPlan({
      planTier: newTier,
      planName: planToConfirm.name,
      monthlyRate: pricing.rate,
      billingCycle: pricing.billingCycleLabel,
      benefits: planToConfirm.features,
    });

    refreshData();
    setPlanToConfirm(null);
    setFeedback(`Success! Your membership has been updated to ${planToConfirm.name}. New terms apply on next renewal.`);
    setTimeout(() => setFeedback(null), 5000);
  };

  if (!membership) {
    return <div className="py-20 text-center text-zinc-400">Loading membership records...</div>;
  }

  const currentTierKey = membership.planTier.toLowerCase();
  const currentTierRank = TIER_ORDER[currentTierKey] || 3;

  // Filter plans to display in Explore Plans tab
  const displayedPlans: PlanItem[] =
    planCategoryTab === 'all'
      ? [...PLANS_DATA, ...SPECIALIZED_PLANS_DATA]
      : planCategoryTab === 'specialized'
      ? SPECIALIZED_PLANS_DATA
      : PLANS_DATA;

  return (
    <div className="space-y-8 animate-fadeIn pb-16">
      {/* =========================================================================
          PAGE HEADER (Preserved)
         ========================================================================= */}
      <div className="pb-4 border-b border-white/5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f97316] mb-1.5">
          <CreditCard className="w-3.5 h-3.5" />
          <span>Membership &amp; Account Portal</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white leading-tight">
              Membership &amp; Account
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Manage your tier entitlements, explore flexible coaching plans, and review verified billing invoices.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#121217] border border-white/10 px-3.5 py-1.5 rounded-full shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              {membership.planTier} Tier • {membership.status}
            </span>
          </div>
        </div>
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
          INTERNAL THREE SUBDIVISIONS TAB NAVIGATION
         ========================================================================= */}
      <div className="border-b border-white/10 pb-2">
        <div
          role="tablist"
          aria-label="Membership subdivisions"
          className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#121217] border border-white/10 shadow-lg max-w-fit"
        >
          {/* Tab 1: My Membership */}
          <button
            role="tab"
            aria-selected={activeSubTab === 'my_membership'}
            onClick={() => setActiveSubTab('my_membership')}
            className={`px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'my_membership'
                ? 'bg-[#f97316] text-black shadow-lg shadow-[#f97316]/25'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>My Membership</span>
          </button>

          {/* Tab 2: Explore Plans */}
          <button
            role="tab"
            aria-selected={activeSubTab === 'explore_plans'}
            onClick={() => setActiveSubTab('explore_plans')}
            className={`px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'explore_plans'
                ? 'bg-[#f97316] text-black shadow-lg shadow-[#f97316]/25'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Explore Plans</span>
          </button>

          {/* Tab 3: Billing & Payments */}
          <button
            role="tab"
            aria-selected={activeSubTab === 'billing_payments'}
            onClick={() => setActiveSubTab('billing_payments')}
            className={`px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'billing_payments'
                ? 'bg-[#f97316] text-black shadow-lg shadow-[#f97316]/25'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Billing &amp; Payments</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          SUBDIVISION 1: MY MEMBERSHIP
         ========================================================================= */}
      {activeSubTab === 'my_membership' && (
        <motion.div
          key="subtab-my-membership"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-8"
        >
          {/* Top Row: Current Plan Details & Digital Pass */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Column: Plan Details (~65% / 8 cols) */}
            <div className="lg:col-span-8 bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/10 flex flex-col justify-between shadow-xl">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-3 py-1 rounded-full border border-[#f97316]/20">
                    {membership.planTier} Tier Plan
                  </span>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 ${
                      membership.status === 'Active'
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                        : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {membership.status}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
                  {membership.planName}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 mb-6">
                  Full facility entry, biometric assessment suite, Olympic wing reservations, and recovery sauna cabins.
                </p>

                {/* Dates & Rates Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4">
                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Member Since</span>
                    <span className="font-semibold text-white">{membership.memberSince}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Start Date</span>
                    <span className="font-semibold text-white">{membership.startDate || membership.memberSince}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Next Renewal</span>
                    <span className="font-semibold text-white">{membership.renewalDate}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Current Rate</span>
                    <span className="font-mono font-bold text-[#f97316] text-sm">{membership.monthlyRate}</span>
                  </div>
                </div>

                {membership.pauseRequest && (
                  <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-300 mb-4 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong>Scheduled Pause:</strong> Effective {membership.pauseRequest.startDate} until{' '}
                      {membership.pauseRequest.resumeDate}. Billing suspended during this interval.
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-zinc-500" />
                  Primary Billing: <strong>Visa •••• 4242</strong>
                </span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Auto-renew active
                </span>
              </div>
            </div>

            {/* Right Column: Digital Membership Pass (~35% / 4 cols) */}
            <div className="lg:col-span-4 bg-gradient-to-br from-[#1a1a24] to-[#121217] rounded-3xl p-6 sm:p-7 border border-[#f97316]/30 flex flex-col justify-between shadow-2xl">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#f97316] text-black font-black flex items-center justify-center text-xs">
                      FC
                    </div>
                    <span className="font-black text-sm text-white tracking-wider">FITCLUB</span>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#f97316] bg-[#f97316]/10 px-2.5 py-0.5 rounded border border-[#f97316]/20">
                    Digital Pass
                  </span>
                </div>

                <div className="my-4 p-4 rounded-2xl bg-white text-black flex flex-col items-center justify-center shadow-inner">
                  <div className="w-28 h-28 bg-zinc-950 p-1.5 rounded-lg flex items-center justify-center mb-2">
                    {/* Stylized QR Code Matrix */}
                    <div className="grid grid-cols-5 gap-1 w-full h-full p-1.5 bg-white rounded">
                      {Array.from({ length: 25 }).map((_, i) => (
                        <div
                          key={i}
                          className={`rounded-xs ${
                            (i * 3 + 2) % 2 === 0 || i === 0 || i === 4 || i === 20 || i === 12
                              ? 'bg-black'
                              : 'bg-transparent'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="font-mono font-black text-xs tracking-widest text-black">
                    {currentUser.memberNumber}
                  </span>
                </div>

                <div className="text-center">
                  <span className="block text-sm font-black text-white">{currentUser.name}</span>
                  <span className="block text-xs text-zinc-400 mt-0.5 font-medium">{membership.planName}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/5 text-center text-[10px] text-zinc-500 font-mono">
                Valid at all FitClub locations • Turnstile Ready
              </div>
            </div>
          </div>

          {/* Second Row: Benefits & Access Privileges (7 cols) + Pause & Cancel Actions (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Included Privileges & Access Scope */}
            <div className="lg:col-span-7 bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl space-y-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
                  Active Privileges
                </span>
                <h3 className="text-xl font-black uppercase tracking-tight text-white mb-4">
                  Plan Benefits &amp; Entitlements
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {membership.benefits.map((benefit, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 p-3 rounded-2xl bg-zinc-950/70 border border-white/5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#f97316] shrink-0 mt-0.5" />
                      <span className="text-xs text-zinc-300 font-medium leading-relaxed">{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/5">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                  Access Privileges &amp; Facility Scope
                </span>
                <p className="text-xs text-zinc-400 leading-relaxed">{membership.accessRestrictions}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 font-mono">
                  <span>• Keycard &amp; QR Turnstile Sync</span>
                  <span>• Towel Service Included</span>
                  <span>• Recovery Suite Reservation Cap: 4/mo</span>
                </div>
              </div>
            </div>

            {/* Right: Actions (Pause & Cancel) */}
            <div className="lg:col-span-5 bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl space-y-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
                Account Management
              </span>
              <h3 className="text-xl font-black uppercase tracking-tight text-white mb-2">
                Membership Actions
              </h3>

              <div className="space-y-3">
                {/* Pause Membership */}
                <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <PauseCircle className="w-4 h-4 text-[#f97316]" />
                      Pause Membership
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">Up to 60 days/yr</span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-3 leading-relaxed">
                    Temporarily freeze your access during travel or medical recovery with zero cancellation penalty.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsPauseModalOpen(true)}
                    className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer border border-white/10"
                  >
                    Request Pause
                  </button>
                </div>

                {/* Cancel Membership */}
                <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-zinc-500" />
                      Cancel Membership
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">30-day notice</span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-3 leading-relaxed">
                    Review your contract terms and submit a 30-day notice of cancellation.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCancelModalOpen(true)}
                    className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-red-500/10 text-zinc-400 hover:text-red-400 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer border border-white/10 hover:border-red-500/30"
                  >
                    Review Cancellation Policy
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Auxiliary Help Link */}
          <div className="p-6 rounded-3xl bg-zinc-950 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-white mb-1">
                Looking to adjust your workout regimen or change personal coach?
              </h4>
              <p className="text-xs text-zinc-400">
                You can submit coach assignment updates and special fitness assessments directly through Member Services.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('services')}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors shrink-0 flex items-center gap-2 cursor-pointer"
            >
              <span>Open Member Services</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}

      {/* =========================================================================
          SUBDIVISION 2: EXPLORE PLANS (Includes Standard Tiers + Specialized Programs)
         ========================================================================= */}
      {activeSubTab === 'explore_plans' && (
        <motion.div
          key="subtab-explore-plans"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-8"
        >
          {/* Subheader & Controls Bar */}
          <div className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#f97316] mb-2 bg-[#f97316]/10 px-3 py-1 rounded-full border border-[#f97316]/20">
                  <Sparkles className="w-3 h-3" />
                  <span>Full Gym Program Spectrum</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
                  Explore FitClub Memberships &amp; Specialist Programs
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl">
                  Compare all membership tiers alongside specialized programs including prenatal coaching, calisthenics,
                  active aging, and competition prep. Switch or upgrade anytime.
                </p>
              </div>

              {/* Monthly / Quarterly / Yearly Toggle */}
              <div className="flex flex-col items-start lg:items-end gap-2 w-full sm:w-auto shrink-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                  Billing Cycle
                </span>
                <div className="flex p-1 rounded-2xl bg-zinc-950 border border-white/10 shadow-inner w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedBillingFrequency('monthly')}
                    className={`px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 flex-1 sm:flex-none ${
                      selectedBillingFrequency === 'monthly'
                        ? 'bg-[#f97316] text-black font-black shadow-md shadow-[#f97316]/25'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBillingFrequency('quarterly')}
                    className={`px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 flex-1 sm:flex-none ${
                      selectedBillingFrequency === 'quarterly'
                        ? 'bg-[#f97316] text-black font-black shadow-md shadow-[#f97316]/25'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>Quarterly</span>
                    <span className="text-[9px] px-1 py-0.5 rounded font-black bg-emerald-500/20 text-emerald-400">
                      -10%
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBillingFrequency('yearly')}
                    className={`px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 flex-1 sm:flex-none ${
                      selectedBillingFrequency === 'yearly'
                        ? 'bg-[#f97316] text-black font-black shadow-md shadow-[#f97316]/25'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>Yearly</span>
                    <span className="text-[9px] px-1 py-0.5 rounded font-black bg-emerald-500/20 text-emerald-400">
                      -20%
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Plan Category Switcher Pills */}
            <div className="pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Filter plans by category"
                className="flex p-1 rounded-2xl bg-zinc-950 border border-white/10 gap-1 w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={planCategoryTab === 'membership'}
                  onClick={() => setPlanCategoryTab('membership')}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
                    planCategoryTab === 'membership'
                      ? 'bg-[#f97316] text-black font-black shadow-md shadow-[#f97316]/25'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5 shrink-0" />
                  <span>Standard Memberships (3)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={planCategoryTab === 'specialized'}
                  onClick={() => setPlanCategoryTab('specialized')}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
                    planCategoryTab === 'specialized'
                      ? 'bg-[#f97316] text-black font-black shadow-md shadow-[#f97316]/25'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Specialized Coaching (4)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={planCategoryTab === 'all'}
                  onClick={() => setPlanCategoryTab('all')}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
                    planCategoryTab === 'all'
                      ? 'bg-[#f97316] text-black font-black shadow-md shadow-[#f97316]/25'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>View All Plans (7)</span>
                </button>
              </div>

              {/* Side-by-Side Compare CTA Button */}
              <button
                type="button"
                onClick={() => setIsCompareModalOpen(true)}
                className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors shrink-0 flex items-center gap-2 cursor-pointer border border-white/10"
              >
                <span>Compare Membership Plans</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Dynamic Plans Grid */}
          <div
            className={`grid gap-6 items-stretch ${
              displayedPlans.length <= 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {displayedPlans.map((plan) => {
              const tierKey = plan.id.toLowerCase();
              const isCurrent =
                tierKey === currentTierKey ||
                (membership.planName.toLowerCase().includes(plan.name.toLowerCase()));
              const targetTierRank = TIER_ORDER[tierKey] || 1;
              const isUpgrade = targetTierRank > currentTierRank;
              const isDowngrade = targetTierRank < currentTierRank;
              const pricing = TIER_PRICING_CONFIG[tierKey]?.[selectedBillingFrequency] || {
                rate: '$109 / month',
                displayAmount: '$109',
                periodLabel: 'per month',
                billingCycleLabel: 'Monthly Membership',
              };

              const SpecialtyIcon = SPECIALTY_ICONS[tierKey] || Sparkles;

              return (
                <div
                  key={plan.id}
                  className={`relative rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 ${
                    isCurrent
                      ? 'bg-gradient-to-b from-[#181822] via-[#14141c] to-[#101015] border-2 border-emerald-500/60 shadow-2xl shadow-emerald-500/10'
                      : plan.isPopular
                      ? 'bg-gradient-to-b from-[#181822] via-[#14141c] to-[#101015] border-2 border-[#f97316]/70 shadow-2xl shadow-[#f97316]/15'
                      : 'bg-[#121217] border border-white/10 hover:border-white/20 shadow-xl'
                  }`}
                >
                  {/* Badges on Top */}
                  {isCurrent ? (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-500 text-black text-[11px] font-black uppercase tracking-widest px-4 py-0.5 rounded-full shadow-lg shadow-emerald-500/30 flex items-center gap-1.5 whitespace-nowrap z-10">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>Current Active Plan</span>
                    </div>
                  ) : plan.isPopular ? (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#f97316] text-black text-[11px] font-black uppercase tracking-widest px-4 py-0.5 rounded-full shadow-lg shadow-[#f97316]/30 whitespace-nowrap z-10">
                      Most Popular
                    </div>
                  ) : null}

                  <div>
                    {/* Specialty Category Tag or Spacer */}
                    <div className="min-h-[22px] mb-2 flex items-center">
                      {plan.specialtyBadge ? (
                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#f97316]">
                          <SpecialtyIcon className="w-3.5 h-3.5" />
                          <span>{plan.specialtyBadge}</span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                          Facility Tier
                        </span>
                      )}
                    </div>

                    {/* Header: Plan Name */}
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white">
                        {plan.name}
                      </h4>
                    </div>

                    <p className="text-xs text-zinc-400 mb-6 min-h-[48px] leading-relaxed">{plan.tagline}</p>

                    {/* Pricing Box */}
                    <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5 mb-6">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono text-3xl font-black text-white">{pricing.displayAmount}</span>
                        <span className="text-xs text-zinc-400 font-medium">/{pricing.periodLabel}</span>
                      </div>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5 text-[11px]">
                        <span className="text-zinc-500">{pricing.billingCycleLabel}</span>
                        {pricing.savingsBadge && (
                          <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                            {pricing.savingsBadge}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Features List */}
                    <div className="space-y-3 mb-6">
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block">
                        Included Entitlements:
                      </span>
                      {plan.features.map((feat) => (
                        <div key={feat} className="flex items-center gap-2.5 text-xs">
                          <div
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                              isCurrent
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : plan.isPopular
                                ? 'bg-[#f97316] text-black'
                                : 'bg-white/10 text-[#f97316]'
                            }`}
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </div>
                          <span className="text-zinc-300 font-medium">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Action */}
                  <div className="pt-4 border-t border-white/5">
                    {isCurrent ? (
                      <div className="w-full py-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Active Tier</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => initiatePlanChange(plan)}
                        className={`w-full py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                          isUpgrade
                            ? 'bg-[#f97316] hover:bg-[#ea580c] text-black shadow-lg shadow-[#f97316]/25'
                            : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
                        }`}
                      >
                        <span>
                          {plan.category === 'specialized'
                            ? `Enroll in ${plan.name}`
                            : isUpgrade
                            ? `Upgrade to ${plan.name}`
                            : isDowngrade
                            ? `Switch to ${plan.name}`
                            : `Choose ${plan.name}`}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <span className="block text-[11px] text-zinc-500 text-center mt-2.5 leading-tight">
                      {plan.recommendedFor}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compare Plans Banner */}
          <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#f97316] shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Compare standard gym access with dedicated specialist coaching?</h4>
                <p className="text-xs text-zinc-400">
                  Inspect our side-by-side matrices comparing facility hours, trainer dedication, recovery suites, and program goals.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCompareModalOpen(true)}
              className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors shrink-0 flex items-center gap-2 cursor-pointer border border-white/10"
            >
              <span>Compare Membership Plans</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}

      {/* =========================================================================
          SUBDIVISION 3: BILLING & PAYMENTS
         ========================================================================= */}
      {activeSubTab === 'billing_payments' && (
        <motion.div
          key="subtab-billing-payments"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-8"
        >
          {/* Summary Metric Cards (5 Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Current Billing Amount */}
            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-zinc-400 mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider">Current Amount</span>
                  <DollarSign className="w-4 h-4 text-[#f97316]" />
                </div>
                <div className="font-mono text-2xl sm:text-3xl font-black text-white">{membership.monthlyRate}</div>
              </div>
              <div className="mt-3 pt-3 border-t border-white/5 text-[11px] text-zinc-400">
                Billing Cycle: <strong className="text-zinc-200">{membership.billingCycle}</strong>
              </div>
            </div>

            {/* Card 2: Next Renewal Date */}
            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-zinc-400 mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider">Next Renewal</span>
                  <Calendar className="w-4 h-4 text-white" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-white">{membership.renewalDate}</div>
              </div>
              <div className="mt-3 pt-3 border-t border-white/5 text-[11px] text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Advance receipt reminder active</span>
              </div>
            </div>

            {/* Card 3: Saved Payment Method */}
            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-zinc-400 mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider">Saved Method</span>
                  <CreditCard className="w-4 h-4 text-[#f97316]" />
                </div>
                <div className="font-mono text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <span>Visa •••• 4242</span>
                  <span className="text-[9px] font-sans font-bold uppercase bg-white/10 px-2 py-0.5 rounded text-zinc-300">
                    Default
                  </span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-white/5 text-[11px] text-zinc-400">
                Expires 08/28 • PCI-DSS Tokenized
              </div>
            </div>

            {/* Card 4: Outstanding Dues & Standing */}
            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-zinc-400 mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider">Account Standing</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="font-mono text-2xl sm:text-3xl font-black text-emerald-400">$0.00 Dues</div>
              </div>
              <div className="mt-3 pt-3 border-t border-white/5 text-[11px] text-zinc-400 flex items-center justify-between">
                <span>Good Standing</span>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                  All Invoices Settled
                </span>
              </div>
            </div>
          </div>

          {/* Full-Width Payment History Table */}
          <div className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
                  Billing Ledger
                </span>
                <h3 className="text-xl font-black uppercase tracking-tight text-white">
                  Payment &amp; Invoice History
                </h3>
              </div>
              <span className="text-xs text-zinc-400 font-mono">
                {payments.length} Verified Transactions
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase font-black tracking-wider text-zinc-500">
                    <th className="pb-3 pr-4">Date</th>
                    <th className="pb-3 pr-4">Invoice #</th>
                    <th className="pb-3 pr-4">Description</th>
                    <th className="pb-3 pr-4">Payment Method</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 pr-4 text-zinc-300 font-medium">{p.date}</td>
                      <td className="py-3.5 pr-4 font-mono text-zinc-400">{p.invoiceNumber}</td>
                      <td className="py-3.5 pr-4 text-white font-semibold">{p.description}</td>
                      <td className="py-3.5 pr-4 text-zinc-400">{p.paymentMethod}</td>
                      <td className="py-3.5 pr-4 font-mono font-bold text-white">{p.amount}</td>
                      <td className="py-3.5 pr-4">
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(p)}
                          className="text-xs text-[#f97316] hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Receipt</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dues & Failed Payment Transparency Protocol */}
          <div className="p-6 rounded-3xl bg-zinc-950 border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300">
              <Lock className="w-3.5 h-3.5 text-[#f97316]" />
              <span>FitClub Auto-Renewal &amp; Payment Integrity Protocol</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-zinc-400 pt-1">
              <div className="p-3.5 rounded-2xl bg-[#121217] border border-white/5">
                <strong className="text-white block mb-1">7-Day Retry Grace Period</strong>
                If your card expires or a recurring transaction declines, we provide 7 continuous grace days before
                any turnstile hold occurs.
              </div>
              <div className="p-3.5 rounded-2xl bg-[#121217] border border-white/5">
                <strong className="text-white block mb-1">Zero Hidden Penalty Fees</strong>
                FitClub never charges surprise administrative late fees on initial banking processor retries.
              </div>
              <div className="p-3.5 rounded-2xl bg-[#121217] border border-white/5">
                <strong className="text-white block mb-1">Need to Change Payment Card?</strong>
                Speak directly with the member desk or submit a payment method update ticket in Member Services.
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* =========================================================================
          PLAN CHANGE CONFIRMATION MODAL (Workflow)
         ========================================================================= */}
      <AnimatePresence>
        {planToConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/15 max-w-lg w-full relative shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setPlanToConfirm(null)}
                className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center mb-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-3 py-1 rounded-full inline-block mb-2 border border-[#f97316]/20">
                  Plan Adjustment Authorization
                </span>
                <h3 className="text-2xl font-black uppercase tracking-tight text-white mb-1">
                  Confirm Plan Switch
                </h3>
                <p className="text-xs text-zinc-400">
                  Review the adjusted tier inclusions and billing details before confirming.
                </p>
              </div>

              {/* Plan Comparison Summary */}
              <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-3 mb-6 text-xs">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <span className="text-zinc-500 uppercase font-bold text-[10px]">Current Plan</span>
                  <span className="text-zinc-300 font-bold">{membership.planName} ({membership.monthlyRate})</span>
                </div>
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <span className="text-[#f97316] uppercase font-bold text-[10px]">Target Plan</span>
                  <span className="text-white font-black text-sm">{planToConfirm.name}</span>
                </div>
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <span className="text-zinc-500 uppercase font-bold text-[10px]">Selected Billing</span>
                  <span className="text-white font-bold capitalize">
                    {selectedBillingFrequency} ({TIER_PRICING_CONFIG[planToConfirm.id.toLowerCase()]?.[selectedBillingFrequency]?.rate})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 uppercase font-bold text-[10px]">Payment Account</span>
                  <span className="text-zinc-300 font-mono">Visa •••• 4242</span>
                </div>
              </div>

              {/* Terms Checkbox */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-zinc-950/60 border border-white/5 cursor-pointer text-xs text-zinc-300 mb-6">
                <input
                  type="checkbox"
                  checked={hasAuthorizedChange}
                  onChange={(e) => setHasAuthorizedChange(e.target.checked)}
                  className="mt-0.5 rounded border-white/20 text-[#f97316] focus:ring-[#f97316] cursor-pointer"
                />
                <span>
                  I authorize this membership plan adjustment. I acknowledge that tier entitlements and rates will update
                  in accordance with FitClub membership guidelines.
                </span>
              </label>

              {/* Modal Buttons */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setPlanToConfirm(null)}
                  className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!hasAuthorizedChange}
                  onClick={handleConfirmPlanChange}
                  className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    hasAuthorizedChange
                      ? 'bg-[#f97316] hover:bg-[#ea580c] text-black shadow-lg shadow-[#f97316]/25'
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-60'
                  }`}
                >
                  Confirm Plan Change
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          COMPARE PLANS MODAL (Reused Component)
         ========================================================================= */}
      <ComparePlansModal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        onSelectPlan={(planTitle) => {
          setIsCompareModalOpen(false);
          const allPlans = [...PLANS_DATA, ...SPECIALIZED_PLANS_DATA];
          const matchedPlan = allPlans.find((p) =>
            planTitle.toLowerCase().includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(planTitle.toLowerCase())
          );
          if (matchedPlan) {
            initiatePlanChange(matchedPlan);
          }
        }}
      />

      {/* =========================================================================
          PAUSE MEMBERSHIP MODAL
         ========================================================================= */}
      <AnimatePresence>
        {isPauseModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/15 max-w-lg w-full relative shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setIsPauseModalOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center mb-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-3 py-1 rounded-full inline-block mb-2">
                  Membership Pause Protocol
                </span>
                <h3 className="text-2xl font-black uppercase tracking-tight text-white mb-1">
                  Freeze Facility Access
                </h3>
                <p className="text-xs text-zinc-400">
                  Current Plan: <strong className="text-white">{membership.planName}</strong>
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/5 text-xs text-zinc-400 mb-6 space-y-1">
                <span className="font-bold text-zinc-200 block mb-1">Gym Rules for Pausing:</span>
                <p>• Allowed up to {membership.pausePolicy.maxDaysPerYear} days per calendar year.</p>
                <p>• Requires {membership.pausePolicy.noticeDaysRequired} days advance notice prior to next billing date.</p>
                <p>• Pause processing fee: {membership.pausePolicy.fee}.</p>
              </div>

              <form onSubmit={handlePauseSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                      Pause Start Date
                    </label>
                    <input
                      type="date"
                      required
                      value={pauseStartDate}
                      onChange={(e) => setPauseStartDate(e.target.value)}
                      className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                      Expected Resume Date
                    </label>
                    <input
                      type="date"
                      required
                      value={pauseResumeDate}
                      onChange={(e) => setPauseResumeDate(e.target.value)}
                      className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                    Reason for Pause (Optional)
                  </label>
                  <input
                    type="text"
                    value={pauseReason}
                    onChange={(e) => setPauseReason(e.target.value)}
                    placeholder="e.g. Work travel, medical recovery"
                    className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-[#f97316]"
                  />
                </div>

                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsPauseModalOpen(false)}
                    className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-colors shadow-lg shadow-[#f97316]/25 cursor-pointer"
                  >
                    Confirm Pause Request
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          CANCEL MEMBERSHIP MODAL
         ========================================================================= */}
      <AnimatePresence>
        {isCancelModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/15 max-w-md w-full relative shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 mx-auto flex items-center justify-center border border-red-500/30 mb-3">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-black uppercase tracking-tight text-white mb-1">
                  Cancellation Policy
                </h3>
                <p className="text-xs text-zinc-400">
                  FitClub 30-Day Notice Policy
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 text-xs text-zinc-300 leading-relaxed mb-6 space-y-2">
                <p>
                  As outlined in your membership agreement, cancellations require a <strong>30-day notice period</strong>.
                </p>
                <p className="text-zinc-400">
                  Your facility key and coaching benefits will remain fully operational until your effective end date. No further renewal charges will occur thereafter.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(false)}
                  className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Keep My Membership
                </button>
                <button
                  type="button"
                  onClick={handleCancelSubmit}
                  className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider transition-colors shadow-lg shadow-red-600/25 cursor-pointer"
                >
                  Submit 30-Day Notice
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          VIEW OFFICIAL RECEIPT MODAL
         ========================================================================= */}
      <AnimatePresence>
        {selectedReceipt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white text-zinc-900 rounded-3xl p-6 sm:p-8 max-w-md w-full relative shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                aria-label="Close receipt"
                className="absolute top-4 right-4 p-2 rounded-full text-zinc-500 hover:text-black bg-zinc-100 hover:bg-zinc-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="border-b border-zinc-200 pb-4 mb-6 flex items-center justify-between">
                <div>
                  <span className="text-lg font-black tracking-wider text-black">FITCLUB</span>
                  <span className="block text-[10px] text-zinc-500 uppercase font-mono">Official Payment Receipt</span>
                </div>
                <span className="text-xs font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-1 rounded">
                  PAID
                </span>
              </div>

              <div className="space-y-3 text-xs mb-6">
                <div className="flex justify-between py-1 border-b border-zinc-100">
                  <span className="text-zinc-500">Invoice Number</span>
                  <span className="font-mono font-bold text-zinc-900">{selectedReceipt.invoiceNumber}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-100">
                  <span className="text-zinc-500">Transaction Date</span>
                  <span className="text-zinc-900 font-medium">{selectedReceipt.date}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-100">
                  <span className="text-zinc-500">Billed To</span>
                  <span className="text-zinc-900 font-bold">{currentUser.name} ({currentUser.memberNumber})</span>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-100">
                  <span className="text-zinc-500">Description</span>
                  <span className="text-zinc-900">{selectedReceipt.description}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-100">
                  <span className="text-zinc-500">Payment Method</span>
                  <span className="text-zinc-900">{selectedReceipt.paymentMethod}</span>
                </div>
                <div className="flex justify-between pt-2 text-sm font-black text-black">
                  <span>Total Amount Paid</span>
                  <span className="font-mono">{selectedReceipt.amount}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-black text-white font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print or Save PDF</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
