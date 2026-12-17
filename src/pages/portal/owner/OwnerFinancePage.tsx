import React, { useState, useEffect } from 'react';
import {
  Download,
  Search,
  CheckCircle2,
  X,
  Plus,
  Receipt,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type { ExpenseItem } from '../../../types/owner';
import { ownerDataService } from '../../../services/ownerDataService';
import { toast } from 'sonner';

interface OwnerFinancePageProps {
  currentUser?: AuthUser;
  selectedBranchId: string;
}

interface TransactionRecord {
  id: string;
  invoiceNumber: string;
  date: string;
  memberName: string;
  memberNumber: string;
  branchName: string;
  description: string;
  method: string;
  amount: number;
  status: 'Paid' | 'Declined' | 'Refunded' | 'Pending';
}

const INITIAL_TRANSACTIONS: TransactionRecord[] = [
  { id: 'tx-01', invoiceNumber: 'INV-2026-901', date: '2026-10-31 09:15 AM', memberName: 'Alex Morgan', memberNumber: 'FC-84920', branchName: 'Downtown Metro Flagship', description: 'Elite Athletic All-Access Monthly Subscription', method: 'Visa •••• 8912', amount: 249, status: 'Paid' },
  { id: 'tx-02', invoiceNumber: 'INV-2026-902', date: '2026-10-30 02:40 PM', memberName: 'Samantha Wright', memberNumber: 'FC-77410', branchName: 'Olympic District Hub', description: 'Premium Plan Monthly Dues + 2 Guest Passes', method: 'Mastercard •••• 4421', amount: 189, status: 'Paid' },
  { id: 'tx-03', invoiceNumber: 'INV-2026-903', date: '2026-10-29 11:20 AM', memberName: 'Carlos Mendoza', memberNumber: 'FC-65230', branchName: 'Downtown Metro Flagship', description: 'Specialized Hybrid Powerlifting Monthly', method: 'Amex •••• 1092', amount: 199, status: 'Paid' },
  { id: 'tx-04', invoiceNumber: 'INV-2026-904', date: '2026-10-28 04:10 PM', memberName: 'David Miller', memberNumber: 'FC-99120', branchName: 'Downtown Metro Flagship', description: 'Basic Plan Monthly Renewal (Card Expired)', method: 'Visa •••• 3311', amount: 79, status: 'Declined' },
  { id: 'tx-05', invoiceNumber: 'INV-2026-905', date: '2026-10-27 10:05 AM', memberName: 'Jessica Taylor', memberNumber: 'FC-54120', branchName: 'West End Recovery Club', description: 'Pro-rated Medical Freeze Adjustment', method: 'Visa •••• 7710', amount: 74.50, status: 'Refunded' },
  { id: 'tx-06', invoiceNumber: 'INV-2026-906', date: '2026-10-26 01:50 PM', memberName: 'Rachel Evans', memberNumber: 'FC-44910', branchName: 'Olympic District Hub', description: 'Elite Athletic All-Access Monthly Subscription', method: 'Apple Pay (Visa 9901)', amount: 249, status: 'Paid' },
];

export const OwnerFinancePage: React.FC<OwnerFinancePageProps> = ({
  selectedBranchId,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'expenses'>('overview');
  const [period, setPeriod] = useState<string>('This Month (Oct 2026)');
  const [searchTx, setSearchTx] = useState('');
  const [statusTxFilter, setStatusTxFilter] = useState('All');

  // Modals
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

  // New Expense form
  const [expVendor, setExpVendor] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseItem['category']>('Equipment Purchase');
  const [expAmount, setExpAmount] = useState(1200);
  const [expDesc, setExpDesc] = useState('');
  const [expBranch, setExpBranch] = useState(selectedBranchId === 'all' ? 'br-downtown' : selectedBranchId);
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = ownerDataService.subscribe(() => setSyncTick((t) => t + 1));
    return () => unsub();
  }, []);

  const branches = ownerDataService.getBranches();
  const finance = ownerDataService.getFinanceSummary(period, selectedBranchId);
  const expenses = ownerDataService.getExpenses(selectedBranchId);

  const sharedTx = ownerDataService.getSharedTransactions<any>([], selectedBranchId);
  const allTransactions: TransactionRecord[] = sharedTx.length > 0
    ? sharedTx.map((t: any) => ({
        id: t.id,
        invoiceNumber: t.invoiceNumber,
        date: t.date,
        memberName: t.memberName || 'Member',
        memberNumber: t.memberNumber || 'FC-84920',
        branchName: t.branchName || 'Downtown Metro Flagship',
        description: t.description,
        method: t.paymentMethod || 'Card on File',
        amount: Number(t.amount || 0),
        status: (t.status || 'Paid') as TransactionRecord['status'],
      }))
    : INITIAL_TRANSACTIONS;

  const filteredTransactions = allTransactions.filter((tx) => {
    const matchesQuery =
      tx.memberName.toLowerCase().includes(searchTx.toLowerCase()) ||
      tx.invoiceNumber.toLowerCase().includes(searchTx.toLowerCase()) ||
      tx.description.toLowerCase().includes(searchTx.toLowerCase());
    const matchesStatus = statusTxFilter === 'All' || tx.status === statusTxFilter;
    return matchesQuery && matchesStatus;
  });

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expVendor.trim() || expAmount <= 0) {
      toast.error('Please enter vendor and valid amount.');
      return;
    }

    const branch = branches.find((b) => b.id === expBranch) || branches[0];
    ownerDataService.addExpense({
      branchId: branch.id,
      branchName: branch.name,
      category: expCategory,
      vendor: expVendor.trim(),
      amount: Number(expAmount),
      date: new Date().toISOString().split('T')[0],
      status: 'Paid',
      description: expDesc.trim() || 'Facility operating expense',
      receiptNumber: 'REC-' + Date.now().toString().slice(-4),
    });

    toast.success(`Expense of $${expAmount} recorded for ${branch.name}.`);
    setIsAddExpenseOpen(false);
    setExpVendor('');
    setExpDesc('');
  };

  const handleExportReport = () => {
    const rows = [
      ['Invoice ID', 'Date', 'Member', 'Branch', 'Description', 'Amount', 'Status'],
      ...allTransactions.map((t) => [t.invoiceNumber, t.date, t.memberName, t.branchName, t.description, `$${t.amount}`, t.status]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `FitClub_Finance_Report_${selectedBranchId}_Oct2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Finance CSV report downloaded.');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Finance & Payments
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Reconciled collections, outstanding receivables, refunds, transactions and facility operating expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white font-bold focus:border-amber-500 outline-none cursor-pointer"
          >
            <option value="This Month (Oct 2026)">This Month (Oct 2026)</option>
            <option value="Last Month (Sep 2026)">Last Month (Sep 2026)</option>
            <option value="Q3 2026">Q3 2026</option>
            <option value="Year to Date (2026)">Year to Date (2026)</option>
          </select>
          <button
            onClick={handleExportReport}
            className="py-2.5 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setIsAddExpenseOpen(true)}
            className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-4 h-4 text-black" />
            <span>Record Expense</span>
          </button>
        </div>
      </div>

      {/* 2. Top Reconciled Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Collections (Received)</span>
          <div className="text-2xl sm:text-3xl font-black text-green-400 font-teko mt-1">
            ${finance.revenue.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-500">Reconciled bank deposits</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Outstanding Dues</span>
          <div className="text-2xl sm:text-3xl font-black text-yellow-400 font-teko mt-1">
            ${finance.dues.toLocaleString()}
          </div>
          <div className="text-[10px] text-yellow-400/80 font-medium">Pending gateway retries</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Processed Refunds</span>
          <div className="text-2xl sm:text-3xl font-black text-red-400 font-teko mt-1">
            ${finance.refunds.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-500">2 approved freeze claims</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Operating Expenses</span>
          <div className="text-2xl sm:text-3xl font-black text-zinc-300 font-teko mt-1">
            ${finance.expenses.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-500">Lease, payroll & utilities</div>
        </div>

        <div className="col-span-2 lg:col-span-1 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 shadow-lg">
          <span className="text-[10px] text-amber-400 uppercase font-bold">Net Operating Result</span>
          <div className="text-2xl sm:text-3xl font-black text-amber-400 font-teko mt-1">
            ${finance.netOperating.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-400 font-semibold">Positive Cash Flow</div>
        </div>
      </div>

      {/* 3. Internal Tabs */}
      <div className="flex border-b border-white/10 gap-2 sm:gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Financial Overview & Breakdown
        </button>
        <button
          onClick={() => setActiveTab('transactions')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'transactions'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Transaction History ({allTransactions.length})
        </button>
        <button
          onClick={() => setActiveTab('expenses')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'expenses'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Expense Ledger ({expenses.length})
        </button>
      </div>

      {/* =========================================================================
          TAB 1: FINANCIAL OVERVIEW
          ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 space-y-4">
            <h3 className="text-xl font-black uppercase text-white font-teko">
              Revenue Stream Composition
            </h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-zinc-300">Membership Subscriptions</span>
                  <span className="text-white font-mono">${Math.round(finance.revenue * 0.68).toLocaleString()} (68%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full bg-[#f97316] w-[68%]" />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-zinc-300">Personal Coaching Packages</span>
                  <span className="text-white font-mono">${Math.round(finance.revenue * 0.19).toLocaleString()} (19%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full bg-amber-400 w-[19%]" />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-zinc-300">Group Classes & Specialty Seminars</span>
                  <span className="text-white font-mono">${Math.round(finance.revenue * 0.08).toLocaleString()} (8%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full bg-blue-500 w-[8%]" />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-zinc-300">Cryo Spa, Sauna & Retail Supplements</span>
                  <span className="text-white font-mono">${Math.round(finance.revenue * 0.05).toLocaleString()} (5%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full bg-zinc-500 w-[5%]" />
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 space-y-4">
            <h3 className="text-xl font-black uppercase text-white font-teko">
              Payment Gateway Security & Compliance
            </h3>
            <div className="space-y-3 text-xs text-zinc-400 leading-relaxed">
              <div className="p-3 rounded-xl bg-zinc-950 border border-white/5 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
                <span>PCI-DSS Level 1 Encrypted tokenization active on all member cards.</span>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-white/5 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
                <span>Automated smart retries enabled for expired expiration dates.</span>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-white/5 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
                <span>Zero stored CVV / raw card numbers on local infrastructure.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: TRANSACTIONS
          ========================================================================= */}
      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTx}
                onChange={(e) => setSearchTx(e.target.value)}
                placeholder="Search transaction, invoice, or member..."
                className="w-full pl-10 pr-4 py-2 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none"
              />
            </div>

            <select
              value={statusTxFilter}
              onChange={(e) => setStatusTxFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-300 focus:border-amber-400 outline-none cursor-pointer"
            >
              <option value="All">All Transaction Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Declined">Declined</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>

          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[780px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Invoice ID</th>
                  <th className="py-3 px-4">Date / Time</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono font-bold text-white">{tx.invoiceNumber}</td>
                    <td className="py-3.5 px-4 text-zinc-400 text-[11px]">{tx.date}</td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {tx.memberName}
                      <span className="block text-[10px] text-zinc-500 font-mono">{tx.memberNumber}</span>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-300 max-w-[200px] truncate">{tx.description}</td>
                    <td className="py-3.5 px-4 font-mono text-zinc-400 text-[11px]">{tx.method}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-white">${tx.amount}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          tx.status === 'Paid'
                            ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                            : tx.status === 'Declined'
                            ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                            : 'bg-red-500/10 text-red-400 border border-red-500/20'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedTx(tx)}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
                      >
                        View Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: EXPENSE LEDGER
          ========================================================================= */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Vendor / Payee</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Receipt Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {exp.category}
                    </td>
                    <td className="py-3.5 px-4 text-zinc-200">{exp.vendor}</td>
                    <td className="py-3.5 px-4 text-zinc-400">{exp.branchName}</td>
                    <td className="py-3.5 px-4 font-mono text-zinc-400">{exp.date}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-red-400">-${exp.amount.toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-zinc-300 max-w-[220px] truncate">{exp.description}</td>
                    <td className="py-3.5 px-4 font-mono text-zinc-500 text-[10px]">{exp.receiptNumber || 'None'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: VIEW INVOICE / RECEIPT
          ========================================================================= */}
      <AnimatePresence>
        {selectedTx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTx(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-[#121217] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-amber-400" />
                  <span className="font-teko text-xl font-black uppercase text-white">
                    Digital Payment Receipt
                  </span>
                </div>
                <button
                  onClick={() => setSelectedTx(null)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-zinc-950 border border-white/5 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Invoice:</span>
                    <span className="text-white font-mono font-bold">{selectedTx.invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Member:</span>
                    <span className="text-white font-bold">{selectedTx.memberName} ({selectedTx.memberNumber})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Facility:</span>
                    <span className="text-zinc-300">{selectedTx.branchName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Payment Method:</span>
                    <span className="text-zinc-300 font-mono">{selectedTx.method}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2 font-bold">
                    <span className="text-white">Amount Settled:</span>
                    <span className="text-green-400 font-mono text-sm">${selectedTx.amount} USD</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedTx(null)}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Close Receipt
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL: RECORD OPERATING EXPENSE
          ========================================================================= */}
      <AnimatePresence>
        {isAddExpenseOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddExpenseOpen(false)}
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
                  Record Facility Operating Expense
                </h3>
                <button
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateExpense} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Vendor / Payee</label>
                  <input
                    type="text"
                    required
                    value={expVendor}
                    onChange={(e) => setExpVendor(e.target.value)}
                    placeholder="e.g. Eleiko Sports USA"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Category</label>
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value="Rent & Lease">Rent & Lease</option>
                      <option value="Staff Payroll">Staff Payroll</option>
                      <option value="Utilities & Power">Utilities & Power</option>
                      <option value="Equipment Purchase">Equipment Purchase</option>
                      <option value="Maintenance & Repairs">Maintenance & Repairs</option>
                      <option value="Marketing & Ads">Marketing & Ads</option>
                      <option value="Supplements & Retail">Supplements & Retail</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Amount ($ USD)</label>
                    <input
                      type="number"
                      required
                      value={expAmount}
                      onChange={(e) => setExpAmount(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Branch Facility</label>
                  <select
                    value={expBranch}
                    onChange={(e) => setExpBranch(e.target.value)}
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
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Description / Memo</label>
                  <input
                    type="text"
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    placeholder="Invoice note or memo"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddExpenseOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                  >
                    Record Ledger Expense
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
