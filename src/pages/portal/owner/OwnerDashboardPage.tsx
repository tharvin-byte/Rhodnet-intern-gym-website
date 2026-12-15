import React, { useState, useEffect } from 'react';
import {
  Users,
  DollarSign,
  UserPlus,
  AlertTriangle,
  Clock,
  Activity,
  Calendar,
  Wrench,
  ArrowRight,
  ShieldAlert,
  ChevronRight,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { User as AuthUser } from '../../../types/auth';
import type { OwnerTab } from '../../../types/owner';
import { ownerDataService } from '../../../services/ownerDataService';

interface OwnerDashboardPageProps {
  currentUser?: AuthUser;
  selectedBranchId: string;
  onNavigateTab: (tab: OwnerTab) => void;
}

export const OwnerDashboardPage: React.FC<OwnerDashboardPageProps> = ({
  selectedBranchId,
  onNavigateTab,
}) => {
  const [period, setPeriod] = useState<string>('This Month (Oct 2026)');
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = ownerDataService.subscribe(() => setSyncTick((t) => t + 1));
    return () => unsub();
  }, []);

  const branches = ownerDataService.getBranches();
  const branchName = selectedBranchId === 'all'
    ? 'All Facilities'
    : branches.find(b => b.id === selectedBranchId)?.name || 'Selected Branch';

  const finance = ownerDataService.getFinanceSummary(period, selectedBranchId);
  const revenueTrend = ownerDataService.getRevenueTrend(period, selectedBranchId);
  const members = ownerDataService.getMembers(selectedBranchId);
  const activeCount = members.filter(m => m.status === 'Active').length;
  const expiringCount = members.filter(m => m.status === 'Expiring Soon').length;
  const requests = ownerDataService.getRequests(selectedBranchId);
  const pendingRequests = requests.filter(r => r.status === 'Submitted');
  const tickets = ownerDataService.getIssueTickets(selectedBranchId);
  const openTickets = tickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed');
  const urgentTickets = openTickets.filter(t => t.priority === 'High' || t.priority === 'Urgent');

  // Multiplier based on branch filter
  const branchMultiplier = selectedBranchId === 'br-downtown' ? 0.45 : selectedBranchId === 'br-olympic' ? 0.32 : selectedBranchId === 'br-westend' ? 0.23 : 1.0;
  const checkinsToday = Math.round(605 * branchMultiplier);
  const classesToday = Math.round(12 * branchMultiplier) || 4;
  const ptToday = Math.round(28 * branchMultiplier) || 8;

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* 1. Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-black uppercase tracking-widest text-amber-400 mb-1">
            <Sparkles className="w-2.5 h-2.5" /> Executive Intelligence
          </div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Owner Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Monitor your gym's performance, members, staff and daily operations across <span className="text-white font-semibold">{branchName}</span>.
          </p>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white font-bold focus:border-amber-500 outline-none cursor-pointer"
          >
            <option value="This Month (Oct 2026)">This Month (Oct 2026)</option>
            <option value="Last Month (Sep 2026)">Last Month (Sep 2026)</option>
            <option value="Q3 2026">Q3 2026 (Aggregate)</option>
            <option value="Year to Date (2026)">Year to Date (2026)</option>
          </select>
        </div>
      </div>

      {/* 2. Top Business Overview Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Active Members */}
        <div
          onClick={() => onNavigateTab('members')}
          className="p-4 rounded-2xl bg-[#121217] border border-white/10 hover:border-amber-500/40 transition-all cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Active Members</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-teko leading-none">
            {selectedBranchId === 'all' ? 975 : activeCount * 45}
          </div>
          <div className="text-[10px] text-green-400 font-semibold mt-1 flex items-center gap-1">
            <span>+14.2% vs previous period</span>
          </div>
        </div>

        {/* Card 2: Revenue Collected */}
        <div
          onClick={() => onNavigateTab('finance')}
          className="p-4 rounded-2xl bg-[#121217] border border-white/10 hover:border-amber-500/40 transition-all cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Revenue Collected</span>
            <DollarSign className="w-4 h-4 text-green-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-green-400 font-teko leading-none">
            ${finance.revenue.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">
            Excludes pending dues
          </div>
        </div>

        {/* Card 3: New Memberships */}
        <div
          onClick={() => onNavigateTab('members')}
          className="p-4 rounded-2xl bg-[#121217] border border-white/10 hover:border-amber-500/40 transition-all cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">New Memberships</span>
            <UserPlus className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-teko leading-none">
            +{selectedBranchId === 'all' ? 89 : Math.round(89 * branchMultiplier)}
          </div>
          <div className="text-[10px] text-zinc-400 mt-1">
            {period.split(' ')[0]} conversions
          </div>
        </div>

        {/* Card 4: Outstanding Dues */}
        <div
          onClick={() => onNavigateTab('finance')}
          className="p-4 rounded-2xl bg-[#121217] border border-white/10 hover:border-amber-500/40 transition-all cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Outstanding Dues</span>
            <AlertTriangle className="w-4 h-4 text-yellow-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-yellow-400 font-teko leading-none">
            ${finance.dues.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">
            7 pending invoices
          </div>
        </div>

        {/* Card 5: Expiring Soon */}
        <div
          onClick={() => onNavigateTab('members')}
          className="col-span-2 lg:col-span-1 p-4 rounded-2xl bg-[#121217] border border-white/10 hover:border-amber-500/40 transition-all cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Expiring Renewals</span>
            <Clock className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-teko leading-none">
            {selectedBranchId === 'all' ? 14 : Math.max(expiringCount, Math.round(14 * branchMultiplier))}
          </div>
          <div className="text-[10px] text-orange-400/90 font-medium mt-1">
            Due within 14 days
          </div>
        </div>
      </div>

      {/* 3. Main Grid: Revenue Trend Chart (Left) + Needs Attention (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Revenue Breakdown Chart (2 Cols) */}
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-widest font-black text-amber-400">Financial Growth</div>
              <h2 className="text-xl sm:text-2xl font-black uppercase text-white font-teko">
                Revenue & Stream Progression
              </h2>
            </div>
            <button
              onClick={() => onNavigateTab('finance')}
              className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>Detailed Ledger</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Bar Chart Visualization */}
          <div className="space-y-4 pt-2">
            <div className="h-52 flex items-end gap-2 sm:gap-4 pt-6 pb-2 border-b border-white/10">
              {revenueTrend.map((m, idx) => {
                const maxVal = Math.max(...revenueTrend.map(r => r.total));
                const heightPct = Math.round((m.total / maxVal) * 100);
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold text-amber-400 bg-black/80 px-1.5 py-0.5 rounded border border-white/10 select-none">
                      ${(m.total / 1000).toFixed(0)}k
                    </div>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[42px] rounded-t-lg bg-gradient-to-t from-amber-600 via-[#f97316] to-amber-400 shadow-md group-hover:brightness-110 transition-all"
                    />
                    <span className="text-[11px] font-bold text-zinc-400">{m.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Stream Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-[#f97316]" />
                <span>Memberships (68%)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-amber-400" />
                <span>Personal Training (19%)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-blue-500" />
                <span>Group Classes (8%)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-zinc-600" />
                <span>Retail & Spa (5%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Needs Attention Alerts */}
        <div className="p-5 sm:p-6 rounded-3xl bg-[#121217] border border-white/10 shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <h3 className="text-lg font-black uppercase text-white font-teko">Needs Your Attention</h3>
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                {pendingRequests.length + urgentTickets.length} Priority
              </span>
            </div>

            <div className="space-y-3">
              {/* Alert 1: Member Requests */}
              {pendingRequests.slice(0, 2).map((req) => (
                <div
                  key={req.id}
                  onClick={() => onNavigateTab('members')}
                  className="p-3 rounded-2xl bg-zinc-950/80 border border-white/10 hover:border-amber-500/40 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                      {req.type}: {req.subject}
                    </span>
                    <span className="text-[9px] uppercase font-black text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                      Pending
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 line-clamp-1">
                    {req.details.reason || req.details.Reason || req.details.message || 'Member submitted service request.'}
                  </p>
                </div>
              ))}

              {/* Alert 2: Urgent Maintenance */}
              {urgentTickets.map((tkt) => (
                <div
                  key={tkt.id}
                  onClick={() => onNavigateTab('maintenance')}
                  className="p-3 rounded-2xl bg-red-950/20 border border-red-500/30 hover:border-red-500/60 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-red-200 group-hover:text-red-400 transition-colors">
                      Facility: {tkt.equipmentOrLocation}
                    </span>
                    <span className="text-[9px] uppercase font-black text-red-400 bg-red-500/20 px-1.5 py-0.5 rounded">
                      Urgent
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 line-clamp-1">{tkt.description}</p>
                </div>
              ))}

              {/* Alert 3: Outstanding Dues Follow-up */}
              <div
                onClick={() => onNavigateTab('finance')}
                className="p-3 rounded-2xl bg-zinc-950/80 border border-white/10 hover:border-amber-500/40 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                    Dues Reconciliation Required
                  </span>
                  <span className="text-[9px] uppercase font-black text-yellow-400 bg-yellow-500/10 px-1.5 py-0.5 rounded">
                    Action
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">7 member subscription cards expired or declined on 1st billing cycle.</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('reports')}
            className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors mt-2"
          >
            <span>Review Full Operations Report</span>
            <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
          </button>
        </div>
      </div>

      {/* 4. Today's Operations Section */}
      <div className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-black uppercase text-white font-teko">
          Today's Operational Telemetry
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <div className="text-zinc-400 text-xs font-medium mb-1 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              <span>Visits & Check-ins Today</span>
            </div>
            <div className="text-3xl font-black text-white font-teko">{checkinsToday}</div>
            <div className="text-[10px] text-zinc-500">Live IoT turnstile telemetry</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <div className="text-zinc-400 text-xs font-medium mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-400" />
              <span>Classes Scheduled Today</span>
            </div>
            <div className="text-3xl font-black text-white font-teko">{classesToday}</div>
            <div className="text-[10px] text-blue-400 font-semibold">91% average occupancy</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <div className="text-zinc-400 text-xs font-medium mb-1 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-green-400" />
              <span>1-on-1 PT Sessions Today</span>
            </div>
            <div className="text-3xl font-black text-white font-teko">{ptToday}</div>
            <div className="text-[10px] text-zinc-500">All coaches assigned & confirmed</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <div className="text-zinc-400 text-xs font-medium mb-1 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-orange-400" />
              <span>Open Maintenance Tickets</span>
            </div>
            <div className="text-3xl font-black text-white font-teko">{openTickets.length}</div>
            <div className="text-[10px] text-orange-400 font-medium">1 requiring parts order</div>
          </div>
        </div>
      </div>

      {/* 5. Membership Activity & Branch Quick Navigation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white uppercase tracking-wider font-teko text-lg">
              Membership Net Movement
            </span>
            <span className="text-[11px] text-zinc-400">30-day velocity</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5">
              <div className="text-zinc-400 text-[10px] uppercase font-bold">New Joins</div>
              <div className="text-xl font-black text-green-400 font-teko mt-0.5">+{selectedBranchId === 'all' ? 89 : Math.round(89 * branchMultiplier)}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5">
              <div className="text-zinc-400 text-[10px] uppercase font-bold">Renewals</div>
              <div className="text-xl font-black text-blue-400 font-teko mt-0.5">+{selectedBranchId === 'all' ? 142 : Math.round(142 * branchMultiplier)}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5">
              <div className="text-zinc-400 text-[10px] uppercase font-bold">Pauses (Travel/Medical)</div>
              <div className="text-xl font-black text-yellow-400 font-teko mt-0.5">{selectedBranchId === 'all' ? 6 : Math.round(6 * branchMultiplier)}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5">
              <div className="text-zinc-400 text-[10px] uppercase font-bold">Cancellations</div>
              <div className="text-xl font-black text-red-400 font-teko mt-0.5">{selectedBranchId === 'all' ? 12 : Math.round(12 * branchMultiplier)}</div>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-white uppercase tracking-wider font-teko text-lg">
                Quick Action Shortcuts
              </span>
              <span className="text-[10px] font-black uppercase text-amber-400">Direct Workspace Launch</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => onNavigateTab('members')}
                className="p-3 rounded-xl bg-zinc-950/80 hover:bg-white/5 border border-white/5 text-left text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <div className="font-bold text-white">Membership Plans</div>
                <div className="text-[10px] text-zinc-500">Configure tiers & pricing</div>
              </button>
              <button
                onClick={() => onNavigateTab('staff')}
                className="p-3 rounded-xl bg-zinc-950/80 hover:bg-white/5 border border-white/5 text-left text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <div className="font-bold text-white">Trainer Assignments</div>
                <div className="text-[10px] text-zinc-500">Manage client rosters</div>
              </button>
              <button
                onClick={() => onNavigateTab('leads')}
                className="p-3 rounded-xl bg-zinc-950/80 hover:bg-white/5 border border-white/5 text-left text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <div className="font-bold text-white">Lead Pipeline</div>
                <div className="text-[10px] text-zinc-500">Track trials & intake</div>
              </button>
              <button
                onClick={() => onNavigateTab('maintenance')}
                className="p-3 rounded-xl bg-zinc-950/80 hover:bg-white/5 border border-white/5 text-left text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <div className="font-bold text-white">QR Maintenance</div>
                <div className="text-[10px] text-zinc-500">Equipment repair logs</div>
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={() => onNavigateTab('reports')}
              className="w-full py-2 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Launch Multi-Branch Comparative Analytics →</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
