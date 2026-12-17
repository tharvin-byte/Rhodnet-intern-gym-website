import React, { useState, useEffect } from 'react';
import {
  Wrench,
  QrCode,
  Search,
  Plus,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type { EquipmentRecord } from '../../../types/owner';
import type { IssueTicket } from '../../../types/portal';
import { ownerDataService } from '../../../services/ownerDataService';
import { toast } from 'sonner';

interface OwnerMaintenancePageProps {
  currentUser?: AuthUser;
  selectedBranchId: string;
}

export const OwnerMaintenancePage: React.FC<OwnerMaintenancePageProps> = ({
  selectedBranchId,
}) => {
  const [activeTab, setActiveTab] = useState<'issues' | 'equipment' | 'audits'>('issues');
  const [searchTicket, setSearchTicket] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  // Modals
  const [selectedTicket, setSelectedTicket] = useState<IssueTicket | null>(null);
  const [newStatus, setNewStatus] = useState<IssueTicket['status']>('In Progress');
  const [staffNote, setStaffNote] = useState('');
  const [isAddEquipmentOpen, setIsAddEquipmentOpen] = useState(false);
  const [selectedQrPreview, setSelectedQrPreview] = useState<string | null>(null);

  // New Equipment Form
  const [eqName, setEqName] = useState('');
  const [eqCategory, setEqCategory] = useState<EquipmentRecord['category']>('Olympic Platforms');
  const [eqLocation, setEqLocation] = useState('');
  const [eqBranch, setEqBranch] = useState(selectedBranchId === 'all' ? 'br-downtown' : selectedBranchId);
  const [eqQr, setEqQr] = useState('QR-DT-PLAT-05');
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = ownerDataService.subscribe(() => setSyncTick((t) => t + 1));
    return () => unsub();
  }, []);

  const branches = ownerDataService.getBranches();
  const tickets = ownerDataService.getIssueTickets(selectedBranchId);
  const equipment = ownerDataService.getEquipment(selectedBranchId);

  const openTickets = tickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed');
  const urgentTickets = openTickets.filter((t) => t.priority === 'High' || t.priority === 'Urgent');

  const filteredTickets = tickets.filter((t) => {
    const matchesQuery =
      t.id.toLowerCase().includes(searchTicket.toLowerCase()) ||
      t.equipmentOrLocation.toLowerCase().includes(searchTicket.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTicket.toLowerCase());
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'All' || t.priority === priorityFilter;
    return matchesQuery && matchesStatus && matchesPriority;
  });

  const handleUpdateTicket = () => {
    if (!selectedTicket) return;
    ownerDataService.updateTicketStatus(selectedTicket.id, newStatus, staffNote.trim());
    toast.success(`Ticket ${selectedTicket.id} updated to status "${newStatus}".`);
    setSelectedTicket(null);
    setStaffNote('');
  };

  const handleCreateEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eqName.trim()) {
      toast.error('Equipment name is required.');
      return;
    }

    const branch = branches.find((b) => b.id === eqBranch) || branches[0];
    const created = ownerDataService.addEquipment({
      qrCode: eqQr.trim() || 'QR-' + Date.now().toString().slice(-4),
      name: eqName.trim(),
      category: eqCategory,
      branchId: branch.id,
      branchName: branch.name,
      location: eqLocation.trim() || 'Main Lifting Floor',
      condition: 'Optimal',
      purchaseDate: new Date().toISOString().split('T')[0],
      lastInspectionDate: new Date().toISOString().split('T')[0],
      nextServiceDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      openIssuesCount: 0,
    });

    toast.success(`Equipment "${created.name}" registered with QR ${created.qrCode}.`);
    setIsAddEquipmentOpen(false);
    setEqName('');
    setEqLocation('');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Maintenance & Facilities
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Manage QR-based member incident reports, machine repairs, facility cleanliness schedules and hardware equipment registers.
          </p>
        </div>

        <button
          onClick={() => setIsAddEquipmentOpen(true)}
          className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4 text-black" />
          <span>+ Register Equipment</span>
        </button>
      </div>

      {/* 2. Top Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Open Incident Tickets</span>
          <div className="text-2xl sm:text-3xl font-black text-white font-teko mt-1">
            {openTickets.length}
          </div>
          <div className="text-[10px] text-zinc-500">Member and staff reports</div>
        </div>

        <div className="p-4 rounded-2xl bg-red-950/20 border border-red-500/30 shadow-lg">
          <span className="text-[10px] text-red-300 uppercase font-bold">Urgent Safety / Hazard</span>
          <div className="text-2xl sm:text-3xl font-black text-red-400 font-teko mt-1">
            {urgentTickets.length}
          </div>
          <div className="text-[10px] text-red-400/80 font-medium">Elevated priority handling</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">In-Progress Repairs</span>
          <div className="text-2xl sm:text-3xl font-black text-amber-400 font-teko mt-1">
            {tickets.filter((t) => t.status === 'In Progress' || t.status === 'Under Review').length + 2}
          </div>
          <div className="text-[10px] text-zinc-500">Assigned technicians on floor</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Resolved (This Month)</span>
          <div className="text-2xl sm:text-3xl font-black text-green-400 font-teko mt-1">
            {tickets.filter((t) => t.status === 'Resolved').length + 18}
          </div>
          <div className="text-[10px] text-green-400 font-semibold">14.5 hr avg resolution</div>
        </div>
      </div>

      {/* 3. Internal Tabs (Consolidated 3 Tabs) */}
      <div className="flex border-b border-white/10 gap-2 sm:gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('issues')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'issues'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          All Issues & QR Tickets ({tickets.length})
        </button>
        <button
          onClick={() => setActiveTab('equipment')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'equipment'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Equipment Register ({equipment.length})
        </button>
        <button
          onClick={() => setActiveTab('audits')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'audits'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Facility Audits & Maintenance Log
        </button>
      </div>

      {/* =========================================================================
          TAB 1: ALL ISSUES & TICKETS
          ========================================================================= */}
      {activeTab === 'issues' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTicket}
                onChange={(e) => setSearchTicket(e.target.value)}
                placeholder="Search ticket ID, station or issue..."
                className="w-full pl-10 pr-4 py-2 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-300 focus:border-amber-400 outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Under Review">Under Review</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-300 focus:border-amber-400 outline-none cursor-pointer"
              >
                <option value="All">All Priorities</option>
                <option value="High">High / Urgent</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[740px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Ticket ID</th>
                  <th className="py-3 px-4">Reported</th>
                  <th className="py-3 px-4">Location / Equipment</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                {filteredTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono font-bold text-white">{t.id}</td>
                    <td className="py-3.5 px-4 text-zinc-400 text-[11px]">{t.createdAt}</td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {t.equipmentOrLocation}
                      {t.qrCode && (
                        <span className="block text-[10px] text-amber-400 font-mono">
                          Linked QR: {t.qrCode}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-zinc-300">{t.category}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          t.priority === 'High'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : t.priority === 'Medium'
                            ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.status === 'Resolved'
                            ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                            : t.status === 'In Progress'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-white/5 text-zinc-400 border border-white/10'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedTicket(t);
                          setNewStatus(t.status);
                          setStaffNote(t.adminNotes || '');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer"
                      >
                        View Ticket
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
          TAB 2: EQUIPMENT REGISTER
          ========================================================================= */}
      {activeTab === 'equipment' && (
        <div className="space-y-4">
          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[740px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Equipment Unit</th>
                  <th className="py-3 px-4">QR Reference</th>
                  <th className="py-3 px-4">Branch & Location</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4">Last Inspection</th>
                  <th className="py-3 px-4">Next Service</th>
                  <th className="py-3 px-4 text-right">Placard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                {equipment.map((eq) => (
                  <tr key={eq.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {eq.name}
                      <span className="block text-[10px] text-zinc-500">{eq.category}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-amber-400 font-bold">{eq.qrCode}</td>
                    <td className="py-3.5 px-4 text-zinc-300">
                      {eq.branchName}
                      <span className="block text-[10px] text-zinc-500">{eq.location}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          eq.condition === 'Optimal'
                            ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                            : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                        }`}
                      >
                        {eq.condition}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-zinc-400">{eq.lastInspectionDate}</td>
                    <td className="py-3.5 px-4 font-mono text-zinc-300">{eq.nextServiceDate}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedQrPreview(eq.qrCode);
                          toast.info(`QR Badge loaded for ${eq.qrCode}`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Print Placard</span>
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
          TAB 3: SANITATION & MAINTENANCE LOG
          ========================================================================= */}
      {activeTab === 'audits' && (
        <div className="space-y-6">
          {/* Top Section: Sanitation & Area Inspection Log */}
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black uppercase text-white font-teko mb-0.5">
                  Sanitation & Area Inspection Log
                </h3>
                <p className="text-xs text-zinc-400">
                  Medical-grade air filtration and multi-zone scheduled deep cleans across all facilities.
                </p>
              </div>
              <span className="text-[10px] text-green-400 font-bold bg-green-500/10 px-2.5 py-1 rounded border border-green-500/20">
                Daily Verification Active
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 space-y-2">
                <div className="font-bold text-white text-sm">Downtown Locker Rooms & Showers</div>
                <div className="text-zinc-400">Deep steam sanitation cycle conducted at 04:00 AM daily.</div>
                <div className="text-green-400 font-bold text-[11px]">Completed & Verified Today</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 space-y-2">
                <div className="font-bold text-white text-sm">West End Hydro Recovery Basin</div>
                <div className="text-zinc-400">UV-C water sanitization cycle active 24/7. Filter flushed 2 hrs ago.</div>
                <div className="text-green-400 font-bold text-[11px]">Water Quality Optimal (pH 7.4)</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 space-y-2">
                <div className="font-bold text-white text-sm">Olympic Turf Conditioning Track</div>
                <div className="text-zinc-400">Antimicrobial spray wash scheduled for tonight at 11:30 PM.</div>
                <div className="text-amber-400 font-bold text-[11px]">Scheduled Tonight</div>
              </div>
            </div>
          </div>

          {/* Bottom Section: Historical Maintenance Audit Log */}
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
              <h3 className="text-lg font-black uppercase text-white font-teko mb-0.5">
                Historical Facility Maintenance Log
              </h3>
              <p className="text-xs text-zinc-400">
                Audited records of completed repairs, component overhauls and compliance sign-offs.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                <div className="flex justify-between font-bold">
                  <span className="text-white">Eleiko Olympic Barbell Bushing Replacement</span>
                  <span className="text-zinc-400 font-mono">Oct 28, 2026</span>
                </div>
                <p className="text-zinc-400 text-[11px]">
                  Replaced inner copper rotation bushing on Olympic Platform 2 barbell. Torque and spin tested to IPF standards. Technician: Jordan Miller.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-1">
                <div className="flex justify-between font-bold">
                  <span className="text-white">Cold Plunge Thermal Chiller Filter Overhaul</span>
                  <span className="text-zinc-400 font-mono">Oct 22, 2026</span>
                </div>
                <p className="text-zinc-400 text-[11px]">
                  Flushed glycol lines, installed new 5-micron particulate filter. Stable holding temperature restored to 39°F. Technician: Nordic Cryo Rep.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: VIEW / UPDATE TICKET
          ========================================================================= */}
      <AnimatePresence>
        {selectedTicket && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTicket(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-[#121217] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-amber-400" />
                  <h3 className="text-xl font-black uppercase text-white font-teko">
                    Ticket #{selectedTicket.id}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-zinc-950 border border-white/5 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Location / Equipment:</span>
                    <span className="text-white font-bold">{selectedTicket.equipmentOrLocation}</span>
                  </div>
                  {selectedTicket.qrCode && (
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Linked QR Placard:</span>
                      <span className="text-amber-400 font-mono">{selectedTicket.qrCode}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Category:</span>
                    <span className="text-zinc-300">{selectedTicket.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Priority:</span>
                    <span className="text-red-400 font-bold uppercase">{selectedTicket.priority}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-400 font-bold uppercase mb-1">Issue Description</label>
                  <div className="p-3 rounded-xl bg-zinc-950 border border-white/5 text-zinc-300 text-xs">
                    {selectedTicket.description}
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-400 font-bold uppercase mb-1">Workflow Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                  >
                    <option value="Submitted">Submitted</option>
                    <option value="Under Review">Under Review</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 font-bold uppercase mb-1">Internal Staff Resolution Note</label>
                  <textarea
                    rows={2}
                    value={staffNote}
                    onChange={(e) => setStaffNote(e.target.value)}
                    placeholder="Work completed, parts ordered, safety check date..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateTicket}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                >
                  Save Status
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL 2: REGISTER EQUIPMENT
          ========================================================================= */}
      <AnimatePresence>
        {isAddEquipmentOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddEquipmentOpen(false)}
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
                  Register Machine or Facility Asset
                </h3>
                <button
                  onClick={() => setIsAddEquipmentOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateEquipment} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Equipment Unit Name</label>
                  <input
                    type="text"
                    required
                    value={eqName}
                    onChange={(e) => setEqName(e.target.value)}
                    placeholder="e.g. Rogue Monster RM-6 Power Rack #2"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Category</label>
                    <select
                      value={eqCategory}
                      onChange={(e) => setEqCategory(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value="Free Weights">Free Weights</option>
                      <option value="Olympic Platforms">Olympic Platforms</option>
                      <option value="Cardio Equipment">Cardio Equipment</option>
                      <option value="Selectorized Machines">Selectorized Machines</option>
                      <option value="Recovery & Spa">Recovery & Spa</option>
                      <option value="Functional Rig">Functional Rig</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">QR Placard Code</label>
                    <input
                      type="text"
                      value={eqQr}
                      onChange={(e) => setEqQr(e.target.value)}
                      placeholder="QR-DT-RACK-02"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white font-mono outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Home Facility</label>
                    <select
                      value={eqBranch}
                      onChange={(e) => setEqBranch(e.target.value)}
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
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Exact Floor Location</label>
                    <input
                      type="text"
                      value={eqLocation}
                      onChange={(e) => setEqLocation(e.target.value)}
                      placeholder="Strength Bay 2 - Platform Right"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddEquipmentOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                  >
                    Register Asset
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* =========================================================================
          MODAL 3: QR PRINT PREVIEW
          ========================================================================= */}
      <AnimatePresence>
        {selectedQrPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedQrPreview(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm bg-[#121217] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-4 text-center"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="font-teko text-xl font-black uppercase text-white">
                  Physical Equipment Placard
                </span>
                <button
                  onClick={() => setSelectedQrPreview(null)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 rounded-2xl bg-white text-black space-y-3 flex flex-col items-center">
                <div className="font-black text-sm tracking-widest uppercase">
                  FITCLUB REPORTING TARGET
                </div>
                <div className="w-36 h-36 border-4 border-black rounded-xl p-2 flex items-center justify-center">
                  <QrCode className="w-28 h-28 text-black" />
                </div>
                <div className="font-mono text-xs font-bold">{selectedQrPreview}</div>
                <div className="text-[10px] text-zinc-700">Scan via FitClub Mobile to report incident</div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  onClick={() => setSelectedQrPreview(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    toast.success(`Placard ${selectedQrPreview} sent to network label printer.`);
                    setSelectedQrPreview(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer"
                >
                  Print Label
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
