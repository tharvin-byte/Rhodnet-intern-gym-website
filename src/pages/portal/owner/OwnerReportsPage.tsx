import React, { useState, useEffect } from 'react';
import {
  Download,
  Layers,
  Sparkles,
  DollarSign,
  Users,
  ShieldCheck,
  TrendingUp,
  BarChart3,
  Clock,
  Activity,
  CheckCircle2,
  PieChart,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import { ownerDataService } from '../../../services/ownerDataService';
import { toast } from 'sonner';

interface OwnerReportsPageProps {
  currentUser?: AuthUser;
  selectedBranchId: string;
}

export const OwnerReportsPage: React.FC<OwnerReportsPageProps> = () => {
  const [activeTab, setActiveTab] = useState<'analytics' | 'comparison'>('analytics');
  const [datePeriod, setDatePeriod] = useState('October 2026');
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = ownerDataService.subscribe(() => setSyncTick((t) => t + 1));
    return () => unsub();
  }, []);

  const comparisonMetrics = ownerDataService.getBranchComparisonMetrics(datePeriod);

  // Highest performing highlights
  const highestRevBranch = [...comparisonMetrics].sort((a, b) => b.revenueCollected - a.revenueCollected)[0];
  const highestMemberBranch = [...comparisonMetrics].sort((a, b) => b.activeMembers - a.activeMembers)[0];
  const highestRetentionBranch = [...comparisonMetrics].sort((a, b) => b.retentionRate - a.retentionRate)[0];

  const handleExportCsv = () => {
    const rows = [
      ['Branch', 'Active Members', 'New Joins', 'Cancellations', 'Revenue Collected', 'Outstanding Dues', 'Retention Rate', 'Avg Daily Attendance', 'Class Occupancy', 'Trainer Utilization', 'Revenue/Member'],
      ...comparisonMetrics.map((m) => [
        m.branchName,
        m.activeMembers,
        m.newJoins,
        m.cancellations,
        `$${m.revenueCollected}`,
        `$${m.outstandingDues}`,
        `${m.retentionRate}%`,
        m.avgDailyAttendance,
        `${m.classOccupancyRate}%`,
        `${m.trainerUtilizationRate}%`,
        `$${m.revenuePerMember}`,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `FitClub_Branch_Comparison_${datePeriod}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Comparative analytics CSV exported.');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header & Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-black uppercase tracking-widest text-amber-400 mb-1">
            <Sparkles className="w-2.5 h-2.5" /> Executive Intelligence & Benchmarking
          </div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Reports & Analytics
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Comprehensive business performance, cross-facility benchmarking and consolidated intelligence.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={datePeriod}
            onChange={(e) => setDatePeriod(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white font-bold focus:border-amber-500 outline-none cursor-pointer"
          >
            <option value="October 2026">October 2026</option>
            <option value="September 2026">September 2026</option>
            <option value="Q3 2026">Q3 2026 (July - Sept)</option>
            <option value="Full Year 2026">Full Year 2026 (YTD)</option>
          </select>

          <button
            onClick={handleExportCsv}
            className="py-2 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Export Report</span>
          </button>
        </div>
      </div>

      {/* 2. Streamlined Navigation Tabs (Consolidated into 2 High-Density Tabs) */}
      <div className="flex border-b border-white/10 gap-3 sm:gap-6 overflow-x-auto no-scrollbar max-w-full">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'analytics'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <BarChart3 className="w-4 h-4 shrink-0" />
          <span>Performance &amp; Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('comparison')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'comparison'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span>Branch Comparison &amp; Benchmarks</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: PERFORMANCE & ANALYTICS (CONSOLIDATED INTELLIGENCE)
          ========================================================================= */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Executive KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest">
                  Total Monthly Revenue
                </span>
                <DollarSign className="w-4 h-4 text-green-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-teko">
                $162,750
              </div>
              <div className="text-[11px] text-green-400 font-bold flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +12.4% vs last period
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest">
                  Active Athlete Base
                </span>
                <Users className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-teko">
                975 Athletes
              </div>
              <div className="text-[11px] text-amber-400 font-bold">
                Across 3 Metro facilities
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest">
                  Net Operating Margin
                </span>
                <Activity className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-blue-400 font-teko">
                69.4% Margin
              </div>
              <div className="text-[11px] text-zinc-400 font-medium">
                $112,400 net cash flow
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest">
                  Equipment Availability
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-teko">
                99.2% Uptime
              </div>
              <div className="text-[11px] text-emerald-400/80 font-medium">
                14.5 hr avg resolution
              </div>
            </div>
          </div>

          {/* Section 1: Financial & Membership Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1A. Financial Structure & Margins */}
            <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <span className="text-[10px] uppercase font-black tracking-widest text-amber-400">
                    Financial Performance
                  </span>
                  <h3 className="text-xl font-black uppercase text-white font-teko">
                    Revenue & Operating Expenditure ({datePeriod})
                  </h3>
                </div>
                <span className="text-xs font-mono text-zinc-400">Reconciled USD</span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between text-zinc-300 font-bold mb-1">
                    <span>Staff Coaching & Operations Payroll (45%)</span>
                    <span className="font-mono text-white">$22,657</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full w-[45%]" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-zinc-300 font-bold mb-1">
                    <span>Facility Lease & Commercial Rent (37%)</span>
                    <span className="font-mono text-white">$18,629</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full w-[37%]" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-zinc-300 font-bold mb-1">
                    <span>Maintenance, Tech & QR Systems (18%)</span>
                    <span className="font-mono text-white">$9,064</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full w-[18%]" />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-bold">Total Operations Cost</span>
                  <span className="text-white font-mono font-bold text-sm">$50,350</span>
                </div>
                <div className="text-right">
                  <span className="text-zinc-500 block text-[10px] uppercase font-bold">Operating Profit</span>
                  <span className="text-green-400 font-mono font-bold text-sm">+$112,400</span>
                </div>
              </div>
            </div>

            {/* 1B. Membership Tier Mix & LTV */}
            <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <span className="text-[10px] uppercase font-black tracking-widest text-amber-400">
                    Athlete Demographics
                  </span>
                  <h3 className="text-xl font-black uppercase text-white font-teko">
                    Tier Mix & Subscription Distribution
                  </h3>
                </div>
                <PieChart className="w-4 h-4 text-zinc-400" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Premium Tier</span>
                  <div className="text-xl sm:text-2xl font-black text-white font-teko">486 Members</div>
                  <div className="text-[11px] text-amber-400 font-semibold">49.8% ($179/mo)</div>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Basic Tier</span>
                  <div className="text-xl sm:text-2xl font-black text-white font-teko">342 Members</div>
                  <div className="text-[11px] text-zinc-400 font-semibold">35.1% ($99/mo)</div>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Elite & Recovery</span>
                  <div className="text-xl sm:text-2xl font-black text-white font-teko">147 Members</div>
                  <div className="text-[11px] text-green-400 font-semibold">15.1% ($299/mo)</div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="text-xs text-zinc-400 flex justify-between font-medium">
                  <span>Subscription Portfolio Balance</span>
                  <span className="text-white font-mono">975 Total Members</span>
                </div>
                <div className="w-full h-3 rounded-full bg-zinc-950 overflow-hidden flex">
                  <div className="h-full bg-amber-500 w-[50%]" title="Premium 49.8%" />
                  <div className="h-full bg-zinc-600 w-[35%]" title="Basic 35.1%" />
                  <div className="h-full bg-green-500 w-[15%]" title="Elite 15.1%" />
                </div>
                <div className="flex justify-between text-[10px] text-zinc-500 font-mono pt-1">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Premium 49.8%</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-zinc-600 inline-block" /> Basic 35.1%</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500 inline-block" /> Elite 15.1%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Operational Intelligence & Attendance Patterns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 2A. Attendance Patterns & Turnstile Traffic */}
            <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <span className="text-[10px] uppercase font-black tracking-widest text-amber-400">
                    Floor Telemetry
                  </span>
                  <h3 className="text-xl font-black uppercase text-white font-teko">
                    Peak Usage & Check-in Density
                  </h3>
                </div>
                <Clock className="w-4 h-4 text-zinc-400" />
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">Morning Rush (06:00 AM - 08:30 AM)</span>
                    <span className="text-[11px] font-mono font-bold text-amber-400">38% Daily Volume</span>
                  </div>
                  <p className="text-zinc-400 text-xs">
                    Heavy turnstile scan density. High demand for Olympic lifting platforms and cardio decks.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">Evening Prime (05:00 PM - 08:00 PM)</span>
                    <span className="text-[11px] font-mono font-bold text-amber-400">47% Daily Volume</span>
                  </div>
                  <p className="text-zinc-400 text-xs">
                    Peak group classes and personal training hours. Studio capacity utilization reaches 94%.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">Midday Off-Peak (11:00 AM - 03:00 PM)</span>
                    <span className="text-[11px] font-mono font-bold text-zinc-400">15% Daily Volume</span>
                  </div>
                  <p className="text-zinc-400 text-xs">
                    Optimal window for equipment sanitization, scheduled maintenance and prospective member walk-ins.
                  </p>
                </div>
              </div>
            </div>

            {/* 2B. Staff & Equipment Operations */}
            <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <span className="text-[10px] uppercase font-black tracking-widest text-amber-400">
                    Operations & Staffing
                  </span>
                  <h3 className="text-xl font-black uppercase text-white font-teko">
                    Coaching Utilization & Asset Reliability
                  </h3>
                </div>
                <ShieldCheck className="w-4 h-4 text-zinc-400" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Class Occupancy</span>
                  <div className="text-2xl font-black text-white font-teko">86.7%</div>
                  <div className="text-[11px] text-green-400 font-semibold">High Studio Attendance</div>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Trainer Utilization</span>
                  <div className="text-2xl font-black text-white font-teko">86.8%</div>
                  <div className="text-[11px] text-amber-400 font-semibold">8 - 14 athletes / coach</div>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Coach Retention</span>
                  <div className="text-2xl font-black text-white font-teko">94.2%</div>
                  <div className="text-[11px] text-blue-400 font-semibold">6-month rolling cycle</div>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Avg Ticket Resolution</span>
                  <div className="text-2xl font-black text-white font-teko">14.5 Hours</div>
                  <div className="text-[11px] text-emerald-400 font-semibold">Zero critical hazards</div>
                </div>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed pt-1">
                All 4 personal trainers maintain active rosters within the optimal 8 to 14 athlete target, ensuring high client engagement without coach burnout. Equipment uptime remained at 99.2% with zero platform downtime during peak hours in {datePeriod}.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: BRANCH COMPARISON & BENCHMARKING (MULTI-FACILITY ANALYSIS)
          ========================================================================= */}
      {activeTab === 'comparison' && (
        <div className="space-y-6">
          {/* Top Performance Highlights Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest">
                  Highest Revenue Facility
                </span>
                <div className="text-xl sm:text-2xl font-black text-white font-teko mt-1">
                  {highestRevBranch?.branchName || 'Loading...'}
                </div>
                <div className="text-xs text-green-400 font-bold mt-0.5">
                  ${(highestRevBranch?.revenueCollected || 0).toLocaleString()} Collected
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-green-500/10 border border-green-500/20 text-green-400 flex items-center justify-center font-black">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest">
                  Largest Active Member Base
                </span>
                <div className="text-xl sm:text-2xl font-black text-white font-teko mt-1">
                  {highestMemberBranch?.branchName || 'Loading...'}
                </div>
                <div className="text-xs text-amber-400 font-bold mt-0.5">
                  {highestMemberBranch?.activeMembers || 0} Active Athletes
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-black">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 shadow-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest">
                  Top Retention Benchmark
                </span>
                <div className="text-xl sm:text-2xl font-black text-white font-teko mt-1">
                  {highestRetentionBranch?.branchName || 'Loading...'}
                </div>
                <div className="text-xs text-blue-400 font-bold mt-0.5">
                  {highestRetentionBranch?.retentionRate || 0}% Monthly Retention
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-black">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Revenue Comparison Bar Chart */}
          <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-black tracking-widest text-amber-400">
                  Cross-Branch Telemetry
                </span>
                <h3 className="text-xl sm:text-2xl font-black uppercase text-white font-teko">
                  Revenue Collected by Facility ({datePeriod})
                </h3>
              </div>
              <span className="text-xs font-mono text-zinc-400">Reconciled USD</span>
            </div>

            {/* Visual comparative bars */}
            <div className="space-y-4 pt-2">
              {comparisonMetrics.map((b) => {
                const maxRev = Math.max(...comparisonMetrics.map((x) => x.revenueCollected));
                const pct = Math.round((b.revenueCollected / maxRev) * 100);
                return (
                  <div key={b.branchId} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-white">{b.branchName}</span>
                      <span className="font-mono font-bold text-amber-400">${b.revenueCollected.toLocaleString()}</span>
                    </div>
                    <div className="w-full h-4 rounded-full bg-zinc-950 border border-white/5 overflow-hidden p-0.5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6 }}
                        className="h-full rounded-full bg-gradient-to-r from-amber-600 via-[#f97316] to-amber-400 shadow-sm"
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
                      <span>{b.activeMembers} Active Members</span>
                      <span>Normalized: ${b.revenuePerMember.toFixed(2)} / member</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Branch-Wise Performance Benchmark Table (With Normalized Metrics) */}
          <div className="border border-white/10 rounded-3xl overflow-hidden bg-[#121217] shadow-xl">
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
              <h3 className="text-lg font-black uppercase text-white font-teko">
                Operational & Financial Branch Comparison Matrix
              </h3>
              <span className="text-[10px] uppercase text-zinc-400 font-semibold">
                Normalized per-member efficiency included
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3.5 px-4">Branch Facility</th>
                    <th className="py-3.5 px-4">Active Members</th>
                    <th className="py-3.5 px-4">New Joins</th>
                    <th className="py-3.5 px-4">Cancellations</th>
                    <th className="py-3.5 px-4">Revenue Collected</th>
                    <th className="py-3.5 px-4">Retention</th>
                    <th className="py-3.5 px-4">Avg Daily Visits</th>
                    <th className="py-3.5 px-4">Class Occ.</th>
                    <th className="py-3.5 px-4">Trainer Util.</th>
                    <th className="py-3.5 px-4">Rev / Member</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                  {comparisonMetrics.map((row) => (
                    <tr key={row.branchId} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-bold text-white">{row.branchName}</td>
                      <td className="py-3.5 px-4 font-mono text-zinc-200 font-semibold">{row.activeMembers}</td>
                      <td className="py-3.5 px-4 font-mono text-green-400 font-bold">+{row.newJoins}</td>
                      <td className="py-3.5 px-4 font-mono text-red-400 font-medium">-{row.cancellations}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-white">${row.revenueCollected.toLocaleString()}</td>
                      <td className="py-3.5 px-4 font-mono text-blue-400 font-semibold">{row.retentionRate}%</td>
                      <td className="py-3.5 px-4 font-mono text-zinc-300">{row.avgDailyAttendance}</td>
                      <td className="py-3.5 px-4 font-mono text-zinc-300">{row.classOccupancyRate}%</td>
                      <td className="py-3.5 px-4 font-mono text-zinc-300">{row.trainerUtilizationRate}%</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                        ${row.revenuePerMember.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
